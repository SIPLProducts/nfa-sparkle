import { describe, expect, it, vi } from "vitest";
import { buildWorkflowMail, resolveWorkflowActorName } from "./workflow-mail.server";

vi.mock("@/integrations/supabase/client.server", () => {
  const profiles = [
    { username: "9002", full_name: "Test Acting User", email: "actor@example.test", status: "ACTIVE" },
    { username: "9003", full_name: "Test Next Approver", email: "next@example.test", status: "ACTIVE" },
  ];
  return { supabaseAdmin: { from: () => ({ select: () => ({
    then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: profiles }).then(resolve),
    ilike: (field: "username" | "email", value: string) => ({ limit: async () => ({ data: profiles.filter((p) => p[field] === value) }) }),
    eq: () => ({ maybeSingle: async () => ({ data: null }) }),
  }) }) } };
});

describe("workflow actor display name", () => {
  it("uses the corresponding User ID name before trying email", async () => {
    const lookup = vi.fn(async () => [{ full_name: " Test Acting User " }]);
    expect(await resolveWorkflowActorName("9002", "actor@example.test", lookup)).toBe("Test Acting User");
    expect(lookup.mock.calls).toHaveLength(1);
  });

  it("falls back to an exact email lookup when the ID has no profile", async () => {
    const lookup = vi.fn(async (field: "username" | "email") => field === "email" ? [{ full_name: "Test Acting User" }] : []);
    expect(await resolveWorkflowActorName("9002", "actor@example.test", lookup)).toBe("Test Acting User");
  });

  it("preserves the actor when names are blank or missing", async () => {
    expect(await resolveWorkflowActorName("9002", "", async () => [{ full_name: " " }])).toBe("9002");
    expect(await resolveWorkflowActorName("9002", "", async () => [])).toBe("9002");
  });

  it("does not choose an ambiguous profile", async () => {
    expect(await resolveWorkflowActorName("9002", "actor@example.test", async () => [
      { full_name: "First User" }, { full_name: "Second User" },
    ])).toBe("9002");
  });

  it("preserves notification preparation when the lookup fails", async () => {
    expect(await resolveWorkflowActorName("9002", "actor@example.test", async () => { throw new Error("Unavailable"); })).toBe("9002");
  });

  it.each(["approve", "reject", "back_to_initiator", "clarification"] as const)("uses the name in both %s email formats without changing identity or recipients", async (action) => {
    const input = { action, enfaNo: "100066", comment: "Test", actor: "9002", actorEmail: "actor@example.test",
      context: { initiator: "9003", approvers: ["9002", "9003"], level: 1 } };
    const mail = await buildWorkflowMail(input);
    expect(mail.text).toContain("By: Test Acting User");
    expect(mail.html).toContain("Test Acting User</td>");
    expect(mail.to).toEqual(["next@example.test"]);
    expect(input.actor).toBe("9002");
    expect(input.context.approvers).toEqual(["9002", "9003"]);
  });
});