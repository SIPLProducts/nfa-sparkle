import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import type { EnfaDocumentProps } from "@/components/document/EnfaDocument";

const mocks = vi.hoisted(() => ({ render: vi.fn(), pdf: vi.fn(), flow: vi.fn() }));
vi.mock("react-dom/client", () => ({ createRoot: () => ({ render: mocks.render, unmount: vi.fn() }) }));
vi.mock("./print-form-pdf", () => ({ createPrintFormPdf: mocks.pdf }));
vi.mock("./sap-approval-flow", async (original) => ({
  ...await original<typeof import("./sap-approval-flow")>(), fetchResolvedSapApprovalFlow: mocks.flow,
}));
import { createApprovalPrintFormPdf } from "./approval-print-pdf";

describe("new approval PDF time presentation", () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

  it("keeps both SAP times and dates in the final PDF when the committed flow provides them", async () => {
    vi.stubGlobal("document", { createElement: () => ({ className: "", remove: vi.fn() }), body: { append: vi.fn() } });
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => callback());
    const { parseSapApprovalFlow } = await import("./sap-approval-flow");
    const approvers = parseSapApprovalFlow({
      USERID1: "1001", APPR1: "akash A", DESIG1: "Senior Deputy Manager",
      DATE1: "20261222", TIME1: "11:54:04",
      USERID2: "1006", APPR2: "thiru sharvi", DESIG2: "Senior Deputy Manager",
      DATE2: "20261222", TIME2: "11:58:33",
    });
    mocks.flow.mockResolvedValue({ functionName: "IT", approvers });
    mocks.pdf.mockResolvedValue({ base64: "PDF", filename: "ENFA-100301.pdf", bytes: new Uint8Array(3) });
    await createApprovalPrintFormPdf({
      nfaNo: "100301", token: "controlled-token", documentStatus: "approved",
      document: { companyCode: "", companyName: "Company", plantLabel: "9000", date: "20261222", initiator: "", nfaType: "", functionName: "IT", subject: "Test", scope: "", budget: "", timeline: "", description: "", approvers: [
        { ...approvers[0], actedTime: "" }, { ...approvers[1], actedTime: "" },
      ] },
      approvalFlow: { plant: "9000", nfaType: "", functionName: "IT" },
      comments: [], approvalComment: "approved by thiru", approverName: "thiru sharvi", approverId: "1006", actingLevel: 2,
    });
    const rendered = mocks.render.mock.calls[0]?.[0] as ReactElement<EnfaDocumentProps>;
    expect(rendered.props.date).toBe("20261222");
    expect(rendered.props.approvers).toEqual(approvers);
    const html = renderToStaticMarkup(rendered);
    expect(html.match(/11:54:04/g)).toHaveLength(1);
    expect(html.match(/11:58:33/g)).toHaveLength(1);
    expect(html).toContain("approved by thiru");
  });

  it.each(["approved", "rejected", "draft"])("preserves API times and fills only final PDF submission time for %s", async (documentStatus) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 22, 11, 58, 30));
    vi.stubGlobal("document", { createElement: () => ({ className: "", remove: vi.fn() }), body: { append: vi.fn() } });
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => callback());
    mocks.flow.mockResolvedValue({ functionName: "IT", approvers: [
      { level: 1, role: "Reviewer", userId: "1001", name: "akash A", actedTime: "11:58:17" },
      { level: 2, role: "Final reviewer", userId: "1006", name: "neethu s", actedTime: "" },
    ] });
    mocks.pdf.mockResolvedValue({ base64: "PDF", filename: "ENFA-100293.pdf", bytes: new Uint8Array(3) });
    const result = await createApprovalPrintFormPdf({
      nfaNo: "100293", token: "controlled-token", documentStatus,
      document: { companyCode: "", companyName: "Company", plantLabel: "9000", date: "", initiator: "", nfaType: "IT ITEMS", functionName: "IT", subject: "Test", scope: "", budget: "", timeline: "", description: "", approvers: [] },
      approvalFlow: { plant: "9000", nfaType: "IT ITEMS", functionName: "IT" },
      comments: [], approvalComment: "", approverName: "neethu s", approverId: "1006", actingLevel: 2,
    });
    const rendered = mocks.render.mock.calls[0]?.[0] as ReactElement<EnfaDocumentProps>;
    expect(rendered.props.approvalPreview).toBe(true);
    expect(rendered.props.approvers?.map((a) => [a.userId, a.actedTime])).toEqual([["1001", "11:58:17"], ["1006", documentStatus === "approved" ? "11:58:30" : ""]]);
    expect(rendered.props.approvers?.[1]?.actedDate).toBe("2026-12-22");
    const html = renderToStaticMarkup(rendered);
    expect(html).not.toContain("User id:");
    expect(html.match(/Time:/g)).toHaveLength(2);
    expect(html.match(/11:58:17/g)).toHaveLength(1);
    if (documentStatus === "approved") expect(html.match(/11:58:30/g)).toHaveLength(1);
    else expect(html).not.toContain("11:58:30");
    expect(result).toEqual({ base64: "PDF", filename: "ENFA-100293.pdf", byteLength: 3 });
    expect(mocks.pdf).toHaveBeenCalledWith(expect.anything(), { nfaNo: "100293", documentStatus });
  });
});