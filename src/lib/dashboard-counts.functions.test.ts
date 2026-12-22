import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  header: vi.fn(),
  access: vi.fn(),
  call: vi.fn(),
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: mocks.header }));
vi.mock("@/lib/user-admin.server", () => ({ assertScreenAccess: mocks.access }));
vi.mock("@/lib/sap-report.server", () => ({ callDashboardCounts: mocks.call }));
import { dashboardCountsForUser } from "./dashboard-counts.server";
import { buildDashboardCountsPayload } from "./sap/dashboard-counts";

const run = ({ context }: { context: { userId: string; supabase: unknown } }) =>
  dashboardCountsForUser(context as Parameters<typeof dashboardCountsForUser>[0]);

function context(roles: string[], username = "9002", roleError: unknown = null) {
  const from = vi.fn((table: string) => ({
    select: () => ({ eq: () => table === "user_role_assignment"
      ? Promise.resolve({ data: roles.map((role_key) => ({ role_key })), error: roleError })
      : { maybeSingle: async () => ({ data: { username } }) } }),
  }));
  return { userId: "signed-in-user", supabase: { from } };
}

describe("Dashboard authenticated role mapping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.access.mockResolvedValue(undefined);
    mocks.header.mockReturnValue(undefined);
    mocks.call.mockResolvedValue({ ok: true, body: '{"LV_INP":3}' });
  });

  it("Admin sends no User ID and does not require a saved username", async () => {
    mocks.header.mockReturnValue("custom_admin");
    const ctx = context(["custom_admin"], "");
    expect((await run({ context: ctx })).error).toBe("");
    expect(mocks.call).toHaveBeenCalledWith("", true);
    expect(ctx.supabase.from).not.toHaveBeenCalledWith("profiles");
    expect(buildDashboardCountsPayload(...mocks.call.mock.calls[0] as [string, boolean])).toEqual({ dashboard: {} });
  });

  it.each(["custom_approver", "custom_initiator", "custom_viewer", "custom_delegate"])("%s retains the signed-in User ID", async (role) => {
    mocks.header.mockReturnValue(role);
    expect((await run({ context: context([role], " sipl_qm ") })).error).toBe("");
    expect(mocks.call).toHaveBeenCalledWith("sipl_qm", false);
  });

  it("multi-role users follow the selected role", async () => {
    const ctx = context(["custom_admin", "custom_approver"]);
    mocks.header.mockReturnValue("custom_admin");
    await run({ context: ctx });
    mocks.header.mockReturnValue("custom_approver");
    await run({ context: ctx });
    expect(mocks.call.mock.calls).toEqual([["", true], ["9002", false]]);
  });

  it("an unassigned Admin selection cannot omit User ID", async () => {
    mocks.header.mockReturnValue("custom_admin");
    await run({ context: context(["custom_approver"]) });
    expect(mocks.call).toHaveBeenCalledWith("9002", false);
  });

  it("preserves missing User ID validation for non-Admin", async () => {
    expect((await run({ context: context(["custom_approver"], "") })).error).toBe("Your user has no User ID saved.");
    expect(mocks.call).not.toHaveBeenCalled();
  });

  it("cannot call SAP when role verification fails", async () => {
    expect((await run({ context: context(["custom_admin"], "", new Error("read failed")) })).error).toBe("Unable to verify Dashboard role.");
    expect(mocks.call).not.toHaveBeenCalled();
  });

  it("retains Dashboard permission checks", async () => {
    mocks.access.mockRejectedValue(new Error("Forbidden"));
    expect((await run({ context: context(["custom_admin"]) })).error).toBe("Dashboard permission required");
    expect(mocks.call).not.toHaveBeenCalled();
  });

  it("preserves SAP failure handling", async () => {
    mocks.call.mockResolvedValue({ ok: false, body: "SAP unavailable" });
    expect((await run({ context: context(["custom_approver"]) })).error).toBe("SAP unavailable");
  });
});