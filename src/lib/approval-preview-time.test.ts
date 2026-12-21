import { describe, expect, it } from "vitest";
import { formatApproverTime } from "@/components/document/EnfaDocument";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EnfaDocument } from "@/components/document/EnfaDocument";
import { parseSapApprovalFlow, restrictToFlow } from "./sap-approval-flow";

describe("Approval Preview API time formatting", () => {
  it("formats compact API time without substituting a clock value", () => {
    expect(formatApproverTime("160241")).toBe("16:02:41");
    expect(formatApproverTime("16:01:20")).toBe("16:01:20");
    expect(formatApproverTime("16:02:07")).toBe("16:02:07");
  });
  it("leaves missing and zero API times empty", () => {
    expect(formatApproverTime(undefined)).toBe("");
    expect(formatApproverTime("")).toBe("");
    expect(formatApproverTime("000000")).toBe("");
    expect(formatApproverTime("00:00:00")).toBe("");
  });

  it.each(["DRAFT", "APPROVED"])("keeps distinct API times and internal IDs while hiding User ID in %s documents", (documentStatus) => {
    const approvers = restrictToFlow([], parseSapApprovalFlow({
      USERID1: "1001", APPR1: "First approver", TIME1: "11:58:17",
      USERID2: "1006", APPR2: "Final approver", TIME2: "120305",
      USERID3: "1007", APPR3: "Pending approver", TIME3: "000000",
    }));
    const html = renderToStaticMarkup(createElement(EnfaDocument, {
      companyName: "Company", nfaNo: "100293", approvers, documentStatus, approvalPreview: true,
    }));
    expect(html).not.toContain("User id:");
    expect(html.match(/Time:/g)).toHaveLength(3);
    expect(html.match(/11:58:17/g)).toHaveLength(1);
    expect(html.match(/12:03:05/g)).toHaveLength(1);
    expect(html).not.toContain("00:00:00");
    expect(approvers.map((a) => a.userId)).toEqual(["1001", "1006", "1007"]);
  });

  it("leaves other Print Form callers' default field presentation unchanged", () => {
    const html = renderToStaticMarkup(createElement(EnfaDocument, {
      companyName: "Company", nfaNo: "100293", approvers: [{ role: "Reviewer", userId: "1001", name: "First approver", actedTime: "11:58:17" }],
    }));
    expect(html).toContain("User id:");
    expect(html).not.toContain("Time:");
    expect(html).toContain("11:58:17");
  });
});