import type { DashboardCounts } from "@/lib/sap/dashboard-counts";
import { getRequestHeader } from "@tanstack/react-start/server";
import { ACTIVE_ROLE_HEADER, resolveActiveRole } from "@/lib/active-role";

/** Server-only counts preparation; the caller is authenticated by the server function. */
export async function dashboardCountsForUser(context: { supabase: any; userId: string }): Promise<{ counts: DashboardCounts | null; error: string }> {
  const { assertScreenAccess } = await import("@/lib/user-admin.server");
  try {
    await assertScreenAccess({ supabase: context.supabase, userId: context.userId }, "dashboard");
  } catch {
    return { counts: null, error: "Dashboard permission required" };
  }
  const { data: assignments, error: roleError } = await context.supabase
    .from("user_role_assignment").select("role_key").eq("user_id", context.userId);
  if (roleError) return { counts: null, error: "Unable to verify Dashboard role." };
  const role = resolveActiveRole(
    (assignments ?? []).map((row: { role_key: string }) => row.role_key),
    getRequestHeader(ACTIVE_ROLE_HEADER),
  );
  if (!role) return { counts: null, error: "Unable to verify Dashboard role." };
  const isAdmin = role === "custom_admin";
  let userName = "";
  if (!isAdmin) {
    const { data: profile } = await context.supabase.from("profiles").select("username").eq("id", context.userId).maybeSingle();
    userName = String(profile?.username ?? "").trim();
    if (!userName) return { counts: null, error: "Your user has no User ID saved." };
  }
  const { callDashboardCounts } = await import("@/lib/sap-report.server");
  const { parseDashboardCounts } = await import("@/lib/sap/dashboard-counts");
  const res = await callDashboardCounts(userName, isAdmin);
  if (!res.ok) {
    const raw = res.body?.trim() ?? "";
    return { counts: null, error: raw && !/^<!doctype html|^<html/i.test(raw) ? raw.slice(0, 200) : (res.error ?? "SAP request failed") };
  }
  const counts = parseDashboardCounts(res.body);
  return counts ? { counts, error: "" } : { counts: null, error: "SAP returned no dashboard counts." };
}
