import { describe, expect, it } from "vitest";
import { fetchResolvedSapApprovalFlow, mergeApprovalFlow, parseSapApprovalFlow, restrictToFlow } from "./sap-approval-flow";

const sapRow = {
  DESIG1: "DIRE-PROJ", USERID1: "22007746",
  DESIG2: "CFO", USERID2: "ABAPCON2",
  DESIG3: "REG. HEAD", USERID3: "22011077",
  DESIG4: "GRP. CFO", USERID4: "22011580",
  DESIG5: "", USERID5: "",
};

describe("SAP approval flow", () => {
  it("retains each API approval level's own time and internal ID in preview preparation", () => {
    const flow = parseSapApprovalFlow({
      DESIG1: "site head", USERID1: "1001", TIME1: "16:01:20",
      DESIG2: "Deputy Gen", USERID2: "1002", TIME2: "16:02:07",
      DESIG3: "Assistant", USERID3: "1003", TIME3: "160241",
      DESIG4: "Reviewer", USERID4: "1004", TIME4: "",
    });
    const prepared = restrictToFlow([], flow);
    expect(prepared.map((a) => a.actedTime)).toEqual(["16:01:20", "16:02:07", "160241", ""]);
    expect(prepared.map((a) => a.userId)).toEqual(["1001", "1002", "1003", "1004"]);
  });
  it("maps every populated designation and user ID in order", () => {
    expect(parseSapApprovalFlow([sapRow])).toEqual([
      { level: 1, role: "DIRE-PROJ", userId: "22007746", name: "", status: "", actedDate: "", actedTime: "" },
      { level: 2, role: "CFO", userId: "ABAPCON2", name: "", status: "", actedDate: "", actedTime: "" },
      { level: 3, role: "REG. HEAD", userId: "22011077", name: "", status: "", actedDate: "", actedTime: "" },
      { level: 4, role: "GRP. CFO", userId: "22011580", name: "", status: "", actedDate: "", actedTime: "" },
    ]);
  });

  it("unwraps nested and stringified SAP responses", () => {
    const wrapped = JSON.stringify({ body: JSON.stringify({ data: [sapRow] }) });
    expect(parseSapApprovalFlow(wrapped)).toHaveLength(4);
  });

  it("fills missing saved fields without losing names or status", () => {
    const merged = mergeApprovalFlow(
      [{ role: "", userId: "", name: "Approver One", status: "Pending" }],
      parseSapApprovalFlow([sapRow]),
    );
    expect(merged[0]).toMatchObject({ role: "DIRE-PROJ", userId: "22007746", name: "Approver One", status: "Pending" });
  });

  it("recovers a missing Function and all seven levels from the Approval Chain API", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (input) => {
      expect(String(input)).toBe("/api/public/sap-approval-chain");
      const levels = Object.fromEntries(Array.from({ length: 7 }, (_, index) => [
        [`DESIG${index + 1}`, `Role ${index + 1}`],
        [`USERID${index + 1}`, `User ${index + 1}`],
      ]).flat());
      return Response.json([{ PSPNR: "9000", FUNCT: "BUDGET DEVIATION", EXTR_TXT: "PROJECTS", ...levels }]);
    };
    try {
      const result = await fetchResolvedSapApprovalFlow({
        plant: "9000", nfaType: "BUDGET DEVIATION", functionName: "",
      }, "header.payload.signature");
      expect(result.functionName).toBe("PROJECTS");
      expect(result.approvers).toHaveLength(7);
      expect(result.approvers[6]).toMatchObject({ role: "Role 7", userId: "User 7" });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
describe("dynamic records with blank NFA Type / Function", () => {
  it("still asks SAP for the chain by plant and NFA number", async () => {
    const originalFetch = globalThis.fetch;
    const calls: { url: string; body: unknown }[] = [];
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      calls.push({ url: String(url), body: JSON.parse(String(init?.body ?? "{}")) });
      return Response.json({ ok: true, approvers: [{ level: 1, role: "site head", userId: "1001" }, { level: 2, role: "SCM HEAD", userId: "9002" }] });
    }) as typeof fetch;
    try {
      const result = await fetchResolvedSapApprovalFlow({ plant: "9000", nfaType: "", functionName: "", enfaNo: "100269" }, "a.b.c");
      expect(calls[0].url).toBe("/api/public/sap-approval-flow");
      expect(calls[0].body).toEqual({ plant: "9000", nfaType: "", functionName: "", enfaNo: "100269" });
      expect(result.approvers.map((a) => a.userId)).toEqual(["1001", "9002"]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
