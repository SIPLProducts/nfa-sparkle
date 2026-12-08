import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  applyRoles,
  assertScreenAccess,
  assertUsernameFree,
  createManagedUserForAdmin,
  getAdminClient as admin,
  normalizeContact,
  normalizeStatus,
  normalizeUsername,
  parseRoleKeys,
  slugify,
} from "./user-admin.server";

export type RoleKey = string;
/** Kept for backwards compatibility with existing imports. */
export type Role = RoleKey;

export interface RoleDef {
  key: string;
  name: string;
  description: string | null;
  is_system: boolean;
  user_count: number;
  screen_count: number;
}

export interface ManagedUser {
  id: string;
  email: string;
  username: string | null;
  full_name: string;
  first_name: string | null;
  last_name: string | null;
  employee_id: string | null;
  company_code: string | null;
  company_series: string | null;
  department: string | null;
  designation: string | null;
  contact: string | null;
  status: string;
  roles: RoleKey[];
  is_active: boolean;
  created_at: string;
  last_sign_in_at: string | null;
}

export interface RolePermissionRow {
  role_key: string;
  screen: string;
  allowed: boolean;
}

/* --------------------------------- roles -------------------------------- */

export const listRoleDefs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<RoleDef[]> => {
    await assertScreenAccess(context as any, "user_management");
    const db = await admin();
    const [{ data: defs }, { data: customAssign }, { data: perms }] = await Promise.all([
      db.from("app_role_def").select("key, name, description, is_system").eq("is_system", false).order("name"),
      db.from("user_role_assignment").select("user_id, role_key"),
      db.from("role_permission").select("role_key, allowed"),
    ]);
    const counts = new Map<string, number>();
    for (const r of customAssign ?? []) {
      counts.set(r.role_key, (counts.get(r.role_key) ?? 0) + 1);
    }
    const screens = new Map<string, number>();
    for (const p of perms ?? []) {
      if (p.allowed && p.role_key) screens.set(p.role_key, (screens.get(p.role_key) ?? 0) + 1);
    }
    return (defs ?? []).map((d: any) => ({
      key: d.key,
      name: d.name,
      description: d.description,
      is_system: d.is_system,
      user_count: counts.get(d.key) ?? 0,
      screen_count: screens.get(d.key) ?? 0,
    }));
  });

export const createRoleDef = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { name: string; description?: string }) => {
    if (!d.name?.trim()) throw new Error("Role name is required");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertScreenAccess(context as any, "user_management");
    const db = await admin();
    const nameKey = slugify(data.name);
    if (!nameKey) throw new Error("Role name must contain letters or numbers");
    const key = `custom_${nameKey}`;
    const { data: existing } = await db.from("app_role_def").select("key, is_system").eq("key", key).maybeSingle();
    if (existing) throw new Error("A role with a similar name already exists");
    const { error } = await db.from("app_role_def").insert({
      key,
      name: data.name.trim(),
      description: data.description?.trim() || null,
      is_system: false,
    });
    if (error) throw new Error(error.message);
    return { key };
  });

export const updateRoleDef = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { key: string; name: string; description?: string }) => {
    if (!d.name?.trim()) throw new Error("Role name is required");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertScreenAccess(context as any, "user_management");
    const db = await admin();
    const { data: row } = await db.from("app_role_def").select("is_system").eq("key", data.key).maybeSingle();
    if (!row) throw new Error("Role not found");
    if (row.is_system) throw new Error("Built-in roles cannot be renamed");
    const { error } = await db
      .from("app_role_def")
      .update({ name: data.name.trim(), description: data.description?.trim() || null })
      .eq("key", data.key);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteRoleDef = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { key: string }) => d)
  .handler(async ({ data, context }) => {
    await assertScreenAccess(context as any, "user_management");
    const db = await admin();
    const { data: row } = await db.from("app_role_def").select("is_system").eq("key", data.key).maybeSingle();
    if (!row) throw new Error("Role not found");
    if (row.is_system) throw new Error("Built-in roles cannot be deleted");
    const { count } = await db
      .from("user_role_assignment")
      .select("id", { count: "exact", head: true })
      .eq("role_key", data.key);
    if ((count ?? 0) > 0) throw new Error("Remove this role from all users before deleting it");
    await db.from("role_permission").delete().eq("role_key", data.key);
    const { error } = await db.from("app_role_def").delete().eq("key", data.key);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* --------------------------------- users -------------------------------- */

export const listManagedUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ManagedUser[]> => {
    await assertScreenAccess(context as any, "user_management");
    const db = await admin();
    const { data: list, error } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error) throw error;
    // Read whole tables (matched in memory below): listing every user ID in the
    // request URL exceeds gateway URL limits once there are many users.
    const [{ data: profiles, error: profileError }, { data: custom, error: roleError }] = await Promise.all([
      db.from("profiles").select("id, full_name, first_name, last_name, email, is_active, username, employee_id, company_code, company_series, department, designation, contact, status").limit(10000),
      db.from("user_role_assignment").select("user_id, role_key").limit(50000),
    ]);
    if (profileError) throw new Error(`Could not load user profiles: ${profileError.message}`);
    if (roleError) throw new Error(`Could not load user roles: ${roleError.message}`);
    const pmap = new Map<string, any>((profiles ?? []).map((p: any) => [p.id, p]));
    const rmap = new Map<string, RoleKey[]>();
    const push = (uid: string, role: string) => {
      const arr = rmap.get(uid) ?? [];
      if (!arr.includes(role)) arr.push(role);
      rmap.set(uid, arr);
    };
    for (const r of custom ?? []) push(r.user_id, r.role_key);
    return list.users
      .filter((u: any) => pmap.get(u.id)?.status !== "DELETED")
      .map((u: any) => {
        const p = pmap.get(u.id);
        return {
          id: u.id,
          email: u.email ?? p?.email ?? "",
          username: p?.username ?? null,
          full_name: p?.full_name ?? (u.user_metadata?.full_name as string) ?? "",
          first_name: p?.first_name ?? null,
          last_name: p?.last_name ?? null,
          employee_id: p?.employee_id ?? null,
          company_code: p?.company_code ?? null,
          company_series: (p as any)?.company_series ?? null,
          department: p?.department ?? null,
          designation: (p as any)?.designation ?? null,
          contact: p?.contact ?? null,
          status: (p?.status as string) ?? "ACTIVE",
          roles: rmap.get(u.id) ?? [],
          is_active: p?.is_active !== false && !u.banned_until,
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at ?? null,
        } as ManagedUser;
      })
      .sort((a: ManagedUser, b: ManagedUser) => (a.created_at < b.created_at ? 1 : -1));
  });

export interface CreateUserPayload {
  USER_ID: string;
  FIRST_NAME: string;
  LAST_NAME: string;
  EMAIL: string;
  STATUS: string;
  CONTACT: string;
  PASSWORD: string;
  CONFPWRD: string;
  ROLE: string;
  EMP_ID: string;
  COMPANY_CODE?: string;
  SERIES?: string;
  DEPT: string;
  DESIG?: string;
}

export interface UpdateUserPayload extends Omit<CreateUserPayload, "PASSWORD" | "CONFPWRD"> {
  ID: string;
}

export const createManagedUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: CreateUserPayload) => d)
  .handler(async ({ data, context }) => {
    return createManagedUserForAdmin(context as any, data);
  });

export const updateManagedUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: UpdateUserPayload) => {
    if (!d.FIRST_NAME?.trim()) throw new Error("First name is required");
    if (!d.LAST_NAME?.trim()) throw new Error("Last name is required");
    d.USER_ID = normalizeUsername(d.USER_ID);
    d.EMAIL = (d.EMAIL ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.EMAIL)) throw new Error("A valid Email ID is required");
    d.CONTACT = normalizeContact(d.CONTACT);
    d.STATUS = normalizeStatus(d.STATUS);
    if (!parseRoleKeys(d.ROLE).length) throw new Error("Select at least one role");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertScreenAccess(context as any, "user_management");
    const db = await admin();
    const roles = parseRoleKeys(data.ROLE);
    if (data.ID === context.userId && !roles.includes("custom_admin")) {
      throw new Error("You cannot remove your own admin role");
    }
    await assertUsernameFree(db, data.USER_ID, data.ID);
    const { data: emailTaken } = await db
      .from("profiles")
      .select("id")
      .ilike("email", data.EMAIL)
      .neq("id", data.ID)
      .maybeSingle();
    if (emailTaken) throw new Error("This Email ID is already used by another account");
    const firstName = data.FIRST_NAME.trim();
    const lastName = data.LAST_NAME.trim();
    const fullName = `${firstName} ${lastName}`;
    await db
      .from("profiles")
      .update({
        full_name: fullName,
        first_name: firstName,
        last_name: lastName,
        email: data.EMAIL,
        username: data.USER_ID,
        employee_id: data.EMP_ID?.trim() || null,
        company_code: data.COMPANY_CODE?.trim() || null,
        company_series: data.SERIES?.trim() || null,
        department: data.DEPT?.trim() || null,
        designation: data.DESIG?.trim() || null,
        contact: data.CONTACT || null,
        status: data.STATUS,
        is_active: data.STATUS === "ACTIVE",
      })
      .eq("id", data.ID);
    const { error: authError } = await db.auth.admin.updateUserById(data.ID, {
      email: data.EMAIL,
      user_metadata: { full_name: fullName },
      ban_duration: data.STATUS === "ACTIVE" ? "none" : "876000h",
    });
    if (authError) throw new Error(authError.message);
    await applyRoles(db, data.ID, roles);
    return { ok: true };
  });


export const resetManagedUserPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; password: string }) => {
    if (!d.password || d.password.length < 8) throw new Error("Password must be at least 8 characters");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertScreenAccess(context as any, "user_management");
    const db = await admin();
    const { error } = await db.auth.admin.updateUserById(data.id, { password: data.password });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setManagedUserActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; active: boolean }) => d)
  .handler(async ({ data, context }) => {
    await assertScreenAccess(context as any, "user_management");
    if (data.id === context.userId && !data.active) throw new Error("You cannot deactivate your own account");
    const db = await admin();
    const { error } = await db.auth.admin.updateUserById(data.id, {
      ban_duration: data.active ? "none" : "876000h",
    });
    if (error) throw new Error(error.message);
    await db
      .from("profiles")
      .update({ is_active: data.active, status: data.active ? "ACTIVE" : "INACTIVE" })
      .eq("id", data.id);
    return { ok: true };
  });

export const deleteManagedUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string }) => {
    if (!d.id?.trim()) throw new Error("User is required");
    return { id: d.id.trim() };
  })
  .handler(async ({ data, context }) => {
    await assertScreenAccess(context as any, "user_management");
    if (data.id === context.userId) throw new Error("You cannot delete your own account");

    const db = await admin();
    const references = [
      ["nfa", "initiator_id"],
      ["nfa_approver", "approver_id"],
      ["nfa_attachment", "uploaded_by"],
      ["nfa_attachment_view", "viewer_id"],
      ["nfa_audit", "actor_id"],
      ["enfa_working_document", "created_by"],
      ["approval_chain", "owner_user_id"],
      ["approval_chain", "created_by"],
      ["approval_chain_level", "approver_id"],
      ["sap_attachment", "uploaded_by"],
      ["sap_record_draft", "updated_by"],
      ["sap_test_log", "actor_id"],
    ] as const;

    const checks = await Promise.all(
      references.map(async ([table, column]) => {
        const { count, error } = await db.from(table).select("*", { count: "exact", head: true }).eq(column, data.id);
        if (error) throw new Error(error.message);
        return count ?? 0;
      }),
    );
    if (checks.some((count) => count > 0)) {
      const { error: banError } = await db.auth.admin.updateUserById(data.id, {
        ban_duration: "876000h",
      });
      if (banError) throw new Error(banError.message);

      const { error: profileError } = await db
        .from("profiles")
        .update({ is_active: false, status: "DELETED" })
        .eq("id", data.id);
      if (profileError) throw new Error(profileError.message);

      const [{ error: systemRoleError }, { error: customRoleError }] = await Promise.all([
        db.from("user_roles").delete().eq("user_id", data.id),
        db.from("user_role_assignment").delete().eq("user_id", data.id),
      ]);
      if (systemRoleError) throw new Error(systemRoleError.message);
      if (customRoleError) throw new Error(customRoleError.message);
      return { ok: true, mode: "access_removed" as const };
    }

    const { error } = await db.auth.admin.deleteUser(data.id);
    if (error) throw new Error(error.message);
    return { ok: true, mode: "permanent" as const };
  });

/* ------------------------------ permissions ----------------------------- */

export const listRolePermissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<RolePermissionRow[]> => {
    await assertScreenAccess(context as any, "user_management");
    const { data, error } = await (await admin()).from("role_permission").select("role_key, screen, allowed");
    if (error) throw error;
    return ((data ?? []) as any[])
      .filter((r) => !!r.role_key)
      .map((r) => ({ role_key: r.role_key as string, screen: r.screen as string, allowed: !!r.allowed }));
  });

export const saveRolePermissions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { rows: RolePermissionRow[] }) => d)
  .handler(async ({ data, context }) => {
    await assertScreenAccess(context as any, "user_management");
    const db = await admin();
    const rows = data.rows.map((r) => ({
      role_key: r.role_key,
      role: null,
      screen: r.screen,
      // never let an admin lock every admin out of user management
      allowed: r.role_key === "custom_admin" && r.screen === "user_management" ? true : r.allowed,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await db.from("role_permission").upsert(rows, { onConflict: "role_key,screen" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
