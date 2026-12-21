import { describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import nodemailer from "nodemailer";
import { prepareWorkflowEmailImage, WORKFLOW_LOGO_CID, WORKFLOW_LOGO_URL } from "./workflow-email-image.server";
import { renderWorkflowMailHtml } from "./workflow-mail.server";
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
const mail = { html: renderWorkflowMailHtml({ action: "approve", final: false, heading: "Awaiting your approval", label: "Approved", enfaNo: "100296", actor: "Actor", comment: "", date: new Date("2026-12-21T07:00:00Z"), applicationUrl: "https://portal.test/approvals?enfa=100296" }), text: "https://portal.test/approvals?enfa=100296", subject: "unchanged" };
const fetchPng = vi.fn<typeof fetch>(async () => new Response(png));
const require = createRequire(import.meta.url);

describe("inline workflow image", () => {
  it("embeds the exact bytes without changing the link, subject or plain text", async () => {
    const result = await prepareWorkflowEmailImage(mail, fetchPng);
    expect(result.html).toContain(`src="cid:${WORKFLOW_LOGO_CID}"`);
    expect(result.html).not.toContain(`src="${WORKFLOW_LOGO_URL}"`);
    expect(result.attachments[0]?.content).toBe(png.toString("base64"));
    expect(result.text).toBe(mail.text);
    expect(result.subject).toBe(mail.subject);
    expect(result.html).toContain('href="https://portal.test/approvals?enfa=100296"');
  });
  it.each([async () => new Response("denied", { status: 403 }), async () => new Response("not png"), async () => new Response(png, { headers: { "content-length": "262145" } }), async () => new Response(new Uint8Array(262145))])("keeps delivery and external fallback on a failed/invalid/oversized image", async (load) => {
    const result = await prepareWorkflowEmailImage(mail, load as typeof fetch);
    expect(result.attachments).toEqual([]);
    expect(result.html).toBe(mail.html);
    expect(result.logoStatus).toBe("fallback");
    expect(["unavailable", "invalid-png", "oversized"]).toContain(result.logoFailure);
  });
  it("composes a related PNG with a matching CID and HTML/plain-text alternatives", async () => {
    const prepared = await prepareWorkflowEmailImage(mail, fetchPng);
    const transporter = nodemailer.createTransport({ streamTransport: true, buffer: true });
    const composed = await transporter.sendMail({ from: "sender@example.test", to: "recipient@example.test", ...prepared });
    const raw = composed.message.toString();
    expect(raw).toContain("multipart/related");
    expect(raw).toContain("multipart/alternative");
    expect(raw).toContain("Content-Type: image/png");
    expect(raw).toContain(`Content-ID: <${WORKFLOW_LOGO_CID}>`);
    expect(raw).toContain("Content-Disposition: inline");
    expect(raw).toContain("Open Application");
    expect(raw.replace(/=\r\n/g, "").replace(/=3D/g, "=")).toContain("https://portal.test/approvals?enfa=100296");
  });
});

for (const folder of ["middleware", "deployment/Quality/middleware", "deployment/Production/middleware"]) {
  const base = new URL(`../../${folder}/`, import.meta.url);
  const { inlineMailAttachments } = require(new URL("mail-attachments.js", base).pathname) as { inlineMailAttachments: (v: unknown) => unknown };
  describe(`${folder} inline attachments`, () => {
    const valid = { filename: "anumati-logo.png", cid: WORKFLOW_LOGO_CID, content: png.toString("base64"), encoding: "base64", contentType: "image/png", contentDisposition: "inline" };
    it("advertises an identifiable inline-image release without sending mail", () => {
      const source = readFileSync(new URL("server.js", base), "utf8");
      const block = source.slice(source.indexOf('app.get("/health"'), source.indexOf('app.get("/systems"'));
      const json = vi.fn();
      runInNewContext(block, { app: { get: (_path: string, handler: (req: unknown, res: unknown) => void) => handler({}, { json }) }, loadSystems: () => [], VERSION: "1.1.0", PORT: 3008, process: { uptime: () => 1 } });
      expect(json).toHaveBeenCalledWith(expect.objectContaining({ mailInlineImages: true, mailRelease: "inline-png-ack-v1" }));
    });
    it("preserves normal emails and the exact inline image", () => {
      expect(inlineMailAttachments(undefined)).toBeUndefined();
      expect(inlineMailAttachments([valid])).toEqual([valid]);
    });
    it.each([{ ...valid, path: "/etc/passwd" }, { ...valid, href: "https://evil.test" }, { ...valid, cid: "wrong" }, { ...valid, content: "not-base64" }, { ...valid, content: Buffer.alloc(262145).toString("base64") }, { ...valid, content: Buffer.from("not PNG").toString("base64") }])("rejects unsafe or oversized input", (invalid) => expect(() => inlineMailAttachments([invalid])).toThrow());
    it("the actual relay handler forwards the inline attachment and rejects unsafe attachments before SMTP", async () => {
      const source = readFileSync(new URL("server.js", base), "utf8");
      const block = source.slice(source.indexOf('app.post("/mail/send"'), source.indexOf('\n/**\n * POST /sap/call'));
      const sendMail = vi.fn(async () => ({ messageId: "test" }));
      let handler!: (req: unknown, res: unknown) => Promise<void>;
      runInNewContext(block, { Buffer, app: { post: (_path: string, _guard: unknown, fn: typeof handler) => { handler = fn; } }, requireSecret: () => {}, require: (name: string) => name === "nodemailer" ? { createTransport: () => ({ sendMail }) } : name === "./mail-attachments" ? { inlineMailAttachments } : { resolveSmtpHost: async (host: string) => host, isTransientNetworkError: () => false }, console: { log: () => {}, error: () => {}, warn: () => {} } });
      const res = { status: vi.fn(), json: vi.fn() }; res.status.mockReturnValue(res);
      const body = { smtp: { host: "smtp.test", port: 465 }, from: "from@example.test", to: ["to@example.test"], html: mail.html, attachments: [valid] };
      await handler({ body }, res);
      expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ html: mail.html, attachments: [valid] }));
      expect(res.json).toHaveBeenCalledWith({ ok: true, messageId: "test", mailRelease: "inline-png-ack-v1", inlineImages: [{ cid: WORKFLOW_LOGO_CID, bytes: png.length }] });
      sendMail.mockClear();
      await handler({ body: { ...body, attachments: [{ ...valid, path: "/etc/passwd" }] } }, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(sendMail).not.toHaveBeenCalled();
    });
  });
}
