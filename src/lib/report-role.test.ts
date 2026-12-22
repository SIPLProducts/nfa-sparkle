import { describe, expect, it, vi } from "vitest";
import { reportOmitsUserId, buildSapReportBody } from "./report-role.server";
import { REPORT_WIRE_KEYS, wrapReportPayload } from "./sap-api-constants";
const transport = vi.hoisted(() => ({ call: vi.fn().mockResolvedValue({ ok: true, body: "[]" }) }));
vi.mock("./sap-call.server", () => ({
  admin: async () => ({ from: () => ({ select: () => ({ or: () => ({ order: () => ({ limit: () => ({ maybeSingle: async () => ({ data: { id: "fixture", username: "connection", path_or_url: "/report", http_method: "PUT", request_headers: { Accept: "application/json" }, request_query: { client: "fixture" } } }) }) }) }) }) }) }),
  loadSystem: async () => null,
  getSecret: async () => null,
  callSap: transport.call,
}));
import { callEnfaReport, buildReportPayload } from "./sap-report.server";

function client(roles: string[], error: unknown = null) {
  const eq = vi.fn().mockResolvedValue({ data: roles.map((role_key) => ({ role_key })), error });
  const from = vi.fn(() => ({ select: () => ({ eq }) }));
  return { from, eq };
}
const filters = Object.fromEntries(Object.keys(REPORT_WIRE_KEYS).map((key, index) => [key, `value-${index}`]));

describe("Reports active-role User ID mapping", () => {
  it("Admin omits User ID even with supplied and connection usernames", async () => {
    const db = client(["custom_admin"]);
    const omit = await reportOmitsUserId(db, "signed-in-user", "custom_admin");
    expect(omit).toBe(true);
    expect(db.eq).toHaveBeenCalledWith("user_id", "signed-in-user");
    const body = buildSapReportBody({ ...filters, user_name: "SIPL_QM" }, "CONNECTION", omit);
    expect(body).toEqual(wrapReportPayload(filters));
    expect(body.report).not.toHaveProperty("user_name");
    expect(db.from).not.toHaveBeenCalledWith("profiles");
  });
  it.each(["custom_approver", "custom_initiator", "custom_viewer", "custom_delegate"])("%s retains the existing User ID mapping", async (role) => {
    const omit = await reportOmitsUserId(client([role]), "user", role);
    expect(omit).toBe(false);
    expect(buildSapReportBody({ ...filters, user_name: "sipl_qm" }, "CONNECTION", omit)).toEqual(wrapReportPayload(filters, "SIPL_QM"));
  });
  it("preserves the existing fallback for non-Admin", () => {
    expect(buildSapReportBody(filters, "connection")).toEqual(wrapReportPayload(filters, "CONNECTION"));
    expect(buildSapReportBody(filters, "").report["user_name"]).toBe("");
  });
  it("multi-role users follow their selected assigned role", async () => {
    const db = client(["custom_admin", "custom_approver"]);
    expect(await reportOmitsUserId(db, "user", "custom_admin")).toBe(true);
    expect(await reportOmitsUserId(db, "user", "custom_approver")).toBe(false);
  });
  it("an unassigned Admin header cannot omit User ID", async () => {
    expect(await reportOmitsUserId(client(["custom_approver"]), "user", "custom_admin")).toBe(false);
  });
  it("missing role selection follows the existing assigned-role resolver", async () => {
    expect(await reportOmitsUserId(client(["custom_admin"]), "user", null)).toBe(true);
    expect(await reportOmitsUserId(client(["custom_approver"]), "user", null)).toBe(false);
  });
  it.each([client([], null), client(["custom_admin"], new Error("read failed"))])("failed role verification cannot enable Admin omission", async (db) => {
    await expect(reportOmitsUserId(db, "user", "custom_admin")).rejects.toThrow("Unable to verify Reports role.");
  });
  it("preserves SAP wire names, including User ID range filters", () => {
    const body = buildSapReportBody(filters, "CONNECTION", true);
    expect(body.report["nfano_to "]).toBe(filters["nfano_to"]);
    expect(body.report["extra_to "]).toBe(filters["extra_to"]);
    expect(body.report["usrid_from"]).toBe(filters["usrid_from"]);
    expect(body.report["usrid_to"]).toBe(filters["usrid_to"]);
    expect(Object.keys(body.report)).toEqual(Object.values(REPORT_WIRE_KEYS));
  });
  it("final Admin SAP transport body cannot reinsert connection User ID", async () => {
    await callEnfaReport(buildReportPayload({ report: { ...filters, user_name: "SIPL_QM" } }), true);
    const request = transport.call.mock.lastCall![0];
    expect(JSON.parse(request.body)).toEqual(wrapReportPayload(filters));
    expect(request.username).toBe("connection");
    expect(request.method).toBe("PUT");
    expect(request.query).toEqual({ client: "fixture" });
  });
  it("final non-Admin SAP transport retains mapped username and filters", async () => {
    await callEnfaReport(buildReportPayload({ report: { ...filters, user_name: "sipl_qm" } }), false);
    expect(JSON.parse(transport.call.mock.lastCall![0].body)).toEqual(wrapReportPayload(filters, "SIPL_QM"));
  });
});
