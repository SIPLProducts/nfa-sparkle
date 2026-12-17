import { describe, expect, it, vi } from "vitest";
import { buildWorkflowMail } from "./workflow-mail.server";

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({
      select: () => ({
        then: (resolve: (value: { data: never[] }) => unknown) => resolve({ data: [] }),
        eq: () => ({ maybeSingle: async () => ({ data: null }) }),
      }),
    }),
  },
}));

describe("workflow inbox subjects", () => {
  it.each([
    ["approve", 1, "Awaiting your approval"],
    ["approve", 2, "Fully approved"],
    ["reject", 1, "Rejected"],
    ["back_to_initiator", 1, "Sent back to initiator"],
    ["clarification", 1, "Clarification requested"],
  ] as const)("brands %s at level %s without changing status", async (action, level, heading) => {
    const mail = await buildWorkflowMail({
      action, enfaNo: "100066", comment: "", actor: "", actorEmail: "",
      context: { initiator: "INIT", approvers: ["A1", "A2"], level },
    });
    expect(mail.subject).toBe(`ANUMATI ENFA NUMBER 100066 — ${heading}`);
  });

  it("uses the actual record number rather than the example number", async () => {
    const mail = await buildWorkflowMail({
      action: "reject", enfaNo: "100183", comment: "", actor: "", actorEmail: "",
      context: { initiator: "INIT", approvers: ["A1"], level: 1 },
    });
    expect(mail.subject).toBe("ANUMATI ENFA NUMBER 100183 — Rejected");
  });
});