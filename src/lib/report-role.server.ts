import { resolveActiveRole } from "./active-role";
import { wrapReportPayload } from "./sap-api-constants";

/** Verify the selected role with the caller's authenticated, RLS-scoped client. */
export async function reportOmitsUserId(client: { from: (table: string) => any }, userId: string, selectedRole: string | null): Promise<boolean> {
  const { data, error } = await client.from("user_role_assignment").select("role_key").eq("user_id", userId);
  if (error) throw new Error("Unable to verify Reports role.");
  const role = resolveActiveRole((data ?? []).map((row: { role_key: string }) => row.role_key), selectedRole);
  if (!role) throw new Error("Unable to verify Reports role.");
  return role === "custom_admin";
}

/** Admin suppresses both caller identity and credential fallback; filters never change. */
export function buildSapReportBody(payload: Record<string, string>, connectionUser: string, omitUserId = false) {
  return wrapReportPayload(payload, omitUserId ? undefined : (payload["user_name"] || connectionUser || "").toUpperCase());
}
