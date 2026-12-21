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
  afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

  it("hides User ID, includes each available API time, and never fabricates a final time", async () => {
    vi.stubGlobal("document", { createElement: () => ({ className: "", remove: vi.fn() }), body: { append: vi.fn() } });
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => callback());
    mocks.flow.mockResolvedValue({ functionName: "IT", approvers: [
      { level: 1, role: "Reviewer", userId: "1001", name: "akash A", actedTime: "11:58:17" },
      { level: 2, role: "Final reviewer", userId: "1006", name: "neethu s", actedTime: "" },
    ] });
    mocks.pdf.mockResolvedValue({ base64: "PDF", filename: "ENFA-100293.pdf", bytes: new Uint8Array(3) });
    const result = await createApprovalPrintFormPdf({
      nfaNo: "100293", token: "controlled-token", documentStatus: "approved",
      document: { companyCode: "", companyName: "Company", plantLabel: "9000", date: "", initiator: "", nfaType: "IT ITEMS", functionName: "IT", subject: "Test", scope: "", budget: "", timeline: "", description: "", approvers: [] },
      approvalFlow: { plant: "9000", nfaType: "IT ITEMS", functionName: "IT" },
      comments: [], approvalComment: "", approverName: "neethu s", approverId: "1006", actingLevel: 2,
    });
    const rendered = mocks.render.mock.calls[0]?.[0] as ReactElement<EnfaDocumentProps>;
    expect(rendered.props.approvalPreview).toBe(true);
    expect(rendered.props.approvers?.map((a) => [a.userId, a.actedTime])).toEqual([["1001", "11:58:17"], ["1006", ""]]);
    const html = renderToStaticMarkup(rendered);
    expect(html).not.toContain("User id:");
    expect(html.match(/Time:/g)).toHaveLength(2);
    expect(html.match(/11:58:17/g)).toHaveLength(1);
    expect(result).toEqual({ base64: "PDF", filename: "ENFA-100293.pdf", byteLength: 3 });
    expect(mocks.pdf).toHaveBeenCalledWith(expect.anything(), { nfaNo: "100293", documentStatus: "approved" });
  });
});