import { afterEach, describe, expect, it, vi } from "vitest";
import { notifyWorkflowAction, sendTestMail } from "./workflow-mail.server";
import { WORKFLOW_LOGO_CID } from "./workflow-email-image.server";
const state = vi.hoisted(() => ({ relay: false, send: vi.fn(async (_message: unknown) => ({ messageId: "test" })), log: vi.fn(async () => ({ error: null })) }));
vi.mock("@/lib/smtp-resolve", () => ({ nodeHostResolvers: async () => [], resolveSmtpHost: async (host: string) => host, isTransientNetworkError: () => false }));
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail: state.send }) } }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: (table: string) => ({
  insert: state.log,
  select: () => {
    const query = { then: (resolve: (v: unknown) => unknown) => resolve({ data: [] }), ilike: () => ({ limit: async () => ({ data: [] }) }), limit: () => ({ maybeSingle: async () => ({ data: { connection_mode: state.relay ? "proxy" : "direct", url: "https://relay.test" } }) }), eq: (_field: string, key: string) => ({ maybeSingle: async () => ({ data: { value: key === "email_config" ? JSON.stringify({ enabled: true, host: "smtp.test", port: 465, fromEmail: "from@example.test", fromName: "Anumati", cc: [], encryption: "ssl" }) : "test-only" } }) }) };
    return query;
  },
}) } }));
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
const input = { action: "approve" as const, enfaNo: "100296", comment: "", actor: "", actorEmail: "", context: { initiator: "init@example.test", approvers: ["a@example.test", "b@example.test"], level: 1 }, portalOrigin: "https://portal.test" };
afterEach(() => { vi.unstubAllGlobals(); state.send.mockClear(); state.log.mockClear(); state.relay = false; });
describe("workflow delivery paths", () => {
  it.each([false, true])("carries CID and exact application URL through relay=%s", async (relay) => {
    state.relay = relay;
    const fetcher = vi.fn<typeof fetch>(async (_url, options) => String(_url).includes("relay.test") ? new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json" } }) : new Response(png));
    vi.stubGlobal("fetch", fetcher);
    await notifyWorkflowAction({ ...input, preResolved: { context: input.context, source: "test" } });
    const message = relay ? JSON.parse(String(fetcher.mock.calls.find(([url]) => String(url).includes("relay.test"))?.[1]?.body)) as Record<string, unknown> : state.send.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(message["html"]).toContain(`cid:${WORKFLOW_LOGO_CID}`);
    expect(message["html"]).toContain('href="https://portal.test/approvals?enfa=100296"');
    expect(message["attachments"]).toEqual([expect.objectContaining({ content: png.toString("base64"), cid: WORKFLOW_LOGO_CID })]);
    expect(state.log).toHaveBeenCalledWith(expect.objectContaining({ status: "sent", source: expect.stringContaining("logo:inline") }));
  });
  it.each([false, true])("records relay acknowledgement=%s without resending an accepted email", async (acknowledged) => {
    state.relay = true;
    const fetcher = vi.fn<typeof fetch>(async (url) => String(url).includes("relay.test") ? new Response(JSON.stringify({ ok: true, ...(acknowledged ? { inlineImages: [{ cid: WORKFLOW_LOGO_CID, bytes: png.length }] } : {}) }), { headers: { "content-type": "application/json" } }) : new Response(png));
    vi.stubGlobal("fetch", fetcher);
    await notifyWorkflowAction({ ...input, preResolved: { context: input.context, source: "test" } });
    expect(fetcher.mock.calls.filter(([url]) => String(url).includes("relay.test"))).toHaveLength(1);
    expect(state.send).not.toHaveBeenCalled();
    expect(state.log).toHaveBeenCalledWith(expect.objectContaining({ status: "sent", source: expect.stringContaining(`logo-relay:${acknowledged ? "acknowledged" : "unverified"}`) }));
  });
  it("does not treat the wrong attachment bytes as a verified relay delivery", async () => {
    state.relay = true;
    vi.stubGlobal("fetch", vi.fn<typeof fetch>(async (url) => String(url).includes("relay.test") ? new Response(JSON.stringify({ ok: true, inlineImages: [{ cid: WORKFLOW_LOGO_CID, bytes: 1 }] })) : new Response(png)));
    await notifyWorkflowAction({ ...input, preResolved: { context: input.context, source: "test" } });
    expect(state.send).not.toHaveBeenCalled();
    expect(state.log).toHaveBeenCalledWith(expect.objectContaining({ status: "sent", source: expect.stringContaining("logo-relay:unverified") }));
  });
  it.each(["reject", "back_to_initiator", "clarification"] as const)("leaves %s delivery unchanged", async (action) => {
    const fetcher = vi.fn<typeof fetch>(); vi.stubGlobal("fetch", fetcher);
    await notifyWorkflowAction({ ...input, action, preResolved: { context: input.context, source: "test" } });
    expect(fetcher).not.toHaveBeenCalled();
    expect(state.send.mock.calls[0]?.[0]).not.toHaveProperty("attachments");
    expect(state.log).toHaveBeenCalledWith(expect.objectContaining({ status: "sent", source: "test,mail:direct" }));
  });
  it("leaves the existing test email free of logo attachments", async () => {
    await sendTestMail("to@example.test");
    expect(state.send).toHaveBeenCalledWith(expect.objectContaining({ subject: "NFA Portal test email" }));
    expect(state.send.mock.calls[0]?.[0]).not.toHaveProperty("attachments");
  });
});
