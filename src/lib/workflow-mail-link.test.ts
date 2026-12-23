import { describe, expect, it, vi } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { buildWorkflowMail } from "./workflow-mail.server";
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ select: () => ({
    then: (resolve: (value: { data: never[] }) => unknown) => resolve({ data: [] }),
    eq: () => ({ maybeSingle: async () => ({ data: null }) }),
  }) }) },
}));
const input = { enfaNo: "100071", comment: "Keep existing comment", actor: "", actorEmail: "", context: { initiator: "INIT", approvers: ["A1", "A2"], level: 1 } };
describe("approval notification links", () => {
  it("includes the same exact application URL in HTML and plain text without changing the subject", async () => {
    const mail = await buildWorkflowMail({ ...input, action: "approve", portalOrigin: "http://localhost:8080" });
    expect(mail.html).toContain('href="http://localhost:8080/approvals?enfa=100071"');
    expect(mail.text).toContain("http://localhost:8080/approvals?enfa=100071");
    expect(mail.subject).toBe("ANUMATI ENFA NUMBER 100071 — Awaiting your approval");
    expect(mail.html).toContain(">Open Application</a>");
    mkdirSync("/tmp/browser/email-application", { recursive: true });
    writeFileSync("/tmp/browser/email-application/email.html", mail.html);
  });
  it("links fully approved emails to the initiator's application", async () => {
    const mail = await buildWorkflowMail({ ...input, action: "approve", context: { ...input.context, level: 2 }, portalOrigin: "http://10.200.1.7:8081" });
    expect(mail.html).toContain('href="http://10.200.1.7:8081/nfa/my?enfa=100071"');
    expect(mail.text).toContain("http://10.200.1.7:8081/nfa/my?enfa=100071");
    expect(mail.people).toEqual(["INIT"]);
    expect(mail.html).toContain(">Open Application</a>");
  });
  it.each(["reject", "back_to_initiator", "clarification"] as const)("leaves %s notification unchanged", async (action) => {
    const before = await buildWorkflowMail({ ...input, action });
    const after = await buildWorkflowMail({ ...input, action, portalOrigin: "https://portal.test" });
    expect(after.html).toBe(before.html);
    expect(after.text).toBe(before.text);
    expect(after.subject).toBe(before.subject);
    expect(after.people).toEqual(before.people);
  });
  it("keeps the plain review sentence without adding a button if no safe URL is available", async () => {
    const mail = await buildWorkflowMail({ ...input, action: "approve", portalOrigin: "javascript:alert(1)" });
    expect(mail.html).toContain("You can review this NFA by clicking the Open Application button below.");
    expect(mail.html).not.toContain("javascript:");
    expect(mail.html).not.toContain(">Open Application</a>");
  });
});
