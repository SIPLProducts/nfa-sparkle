import { describe, expect, it } from "vitest";
import { pickRecipients, friendlyMailError } from "./workflow-mail.server";

const ctx = { initiator: "INIT", approvers: ["A1", "A2", "A3", "", "", "", ""] };

describe("pickRecipients", () => {
  it("approve mid-chain goes to next approver", () => {
    expect(pickRecipients("approve", { ...ctx, level: 1 })).toEqual({ people: ["A2"], final: false });
  });
  it("approve at last level goes to initiator", () => {
    expect(pickRecipients("approve", { ...ctx, level: 3 })).toEqual({ people: ["INIT"], final: true });
  });
  it("reject and back to initiator go to initiator", () => {
    expect(pickRecipients("reject", { ...ctx, level: 2 }).people).toEqual(["INIT"]);
    expect(pickRecipients("back_to_initiator", { ...ctx, level: 2 }).people).toEqual(["INIT"]);
  });
  it("clarification goes to initiator and approvers before the raiser", () => {
    expect(pickRecipients("clarification", { ...ctx, level: 2 }).people).toEqual(["INIT", "A1"]);
  });
});

describe("friendlyMailError", () => {
  it("maps auth errors", () => {
    expect(friendlyMailError({ code: "EAUTH", message: "535" })).toMatch(/App Password/);
  });
  it("maps hosted proxy errors", () => {
    expect(friendlyMailError({ message: "proxy request failed, cannot connect" })).toMatch(/hosted preview/);
  });
});

describe("pickRecipients with User IDs and names", () => {
  const ctx = { initiator: ["22011077", "Sunil"], approvers: [["9001", "MGR"], ["9002"], [], [], [], [], ["9007"]] };
  it("approve goes to the next configured approver, including level 7", () => {
    expect(pickRecipients("approve", { ...ctx, level: 2 })).toEqual({ people: ["9007"], final: false });
  });
  it("final approval goes to the initiator", () => {
    expect(pickRecipients("approve", { ...ctx, level: 7 })).toEqual({ people: ["22011077", "Sunil"], final: true });
  });
  it("clarification includes initiator and approvers before the raiser", () => {
    expect(pickRecipients("clarification", { ...ctx, level: 2 }).people).toEqual(["22011077", "Sunil", "9001", "MGR"]);
  });
});

import { matchEmails } from "./workflow-mail.server";
describe("matchEmails", () => {
  const profiles = [
    { username: "9001", full_name: "thiru sharvi", email: "t@x.com", status: "ACTIVE" },
    { username: "22011077", full_name: "Sunil A", email: "s@x.com", status: "ACTIVE" },
    { username: "abaper", full_name: "sampath yadav", email: "a@x.com", status: "ACTIVE" },
    { username: "9004", full_name: "sampath yadav", email: "b@x.com", status: "ACTIVE" },
    { username: "old", full_name: "old user", email: "o@x.com", status: "DELETED" },
  ];
  it("matches User IDs case-insensitively", () => expect(matchEmails(["22011077"], profiles)).toEqual(["s@x.com"]));
  it("matches a partial SAP name when unique", () => expect(matchEmails(["SUNIL"], profiles)).toEqual(["s@x.com"]));
  it("skips ambiguous names", () => expect(matchEmails(["SAMPATH"], profiles)).toEqual([]));
  it("skips deleted users", () => expect(matchEmails(["old"], profiles)).toEqual([]));
});

import { actingLevel } from "./workflow-mail.server";
describe("server-resolved chain rules", () => {
  it("approve with no known chain emails nobody instead of the initiator", () => {
    expect(pickRecipients("approve", { initiator: "KVVK", approvers: [], level: 1 })).toEqual({ people: [], final: false });
  });
  it("finds the acting level from the approver's User ID", () => {
    expect(actingLevel(["9001", "9002", "9003"], "9002", 1)).toBe(2);
  });
  it("falls back to the screen level when the approver is not in the chain", () => {
    expect(actingLevel(["9001", "9002"], "OTHER", 1)).toBe(1);
  });
});

import { renderWorkflowMailHtml } from "./workflow-mail.server";
describe("workflow mail HTML", () => {
  it.each([false, true])("keeps the approval button unchanged with a plain review sentence (final=%s)", (final) => {
    const applicationUrl = "https://enfa.siplproducts.com/approvals?enfaNo=100287";
    const html = renderWorkflowMailHtml({ action: "approve", final, heading: "Approval", label: "Approved", enfaNo: "100287", actor: "Approver", comment: "", date: new Date(), applicationUrl });
    const paragraph = '<p style="margin:26px 0 0;color:#475569">You can review this NFA by clicking the Open Application button below.</p>';
    const button = `<a href="${applicationUrl}" style="display:inline-block;padding:12px 20px;color:#ffffff;font-size:14px;font-weight:600;text-decoration:underline">Open Application</a>`;
    expect(html).toContain(paragraph);
    expect(html).not.toContain("You can review this NFA in the");
    expect(html).toContain(button);
    expect(html.indexOf(button)).toBeGreaterThan(html.indexOf(paragraph));
    expect(html.match(/<a\b/g)).toHaveLength(1);
  });
  it("does not add a button when the approval has no application URL", () => {
    const html = renderWorkflowMailHtml({ action: "approve", final: false, heading: "Approval", label: "Approved", enfaNo: "100287", actor: "Approver", comment: "", date: new Date() });
    expect(html).toContain("You can review this NFA by clicking the Open Application button below.");
    expect(html).not.toContain(">Open Application</a>");
  });
  it("shows ENFA no and escaped comment", () => {
    const h = renderWorkflowMailHtml({ action: "clarification", final: false, heading: "x", label: "Clarification requested", enfaNo: "100183", subject: "test3", actor: "9002", comment: "<b>check</b>", date: new Date() });
    expect(h).toContain("100183");
    expect(h).toContain("&lt;b&gt;check&lt;/b&gt;");
    expect(h).not.toContain("<b>check</b>");
  });
});

describe("workflow email Action Date", () => {
  const base = { heading: "Notification", label: "Action", enfaNo: "100301", actor: "Approver", comment: "" };
  const variants = [
    { action: "approve" as const, final: false },
    { action: "approve" as const, final: true },
    { action: "reject" as const, final: false },
    { action: "back_to_initiator" as const, final: false },
    { action: "clarification" as const, final: false },
  ];

  it.each(variants)("formats $action (final=$final) with seconds and no AM/PM", (variant) => {
    const html = renderWorkflowMailHtml({ ...base, ...variant, date: new Date("2026-12-17T11:50:43Z") });
    const row = html.match(/Action Date<\/td><td[^>]*>(.*?)<\/td>/)?.[1];
    expect(row).toBe("17 Dec 2026, 17:20:43 (IST)");
    expect(row).not.toMatch(/\b(?:am|pm)\b/i);
  });

  it.each([
    ["2026-12-17T03:34:05Z", "17 Dec 2026, 09:04:05 (IST)"],
    ["2026-12-17T18:30:00Z", "18 Dec 2026, 00:00:00 (IST)"],
    ["2026-12-31T18:30:07Z", "01 Jan 2027, 00:00:07 (IST)"],
  ])("preserves the IST date and zero-pads time for %s", (timestamp, expected) => {
    const html = renderWorkflowMailHtml({ ...base, action: "approve", final: true, date: new Date(timestamp) });
    expect(html.match(/Action Date<\/td><td[^>]*>(.*?)<\/td>/)?.[1]).toBe(expected);
  });
});

describe("approval sequence", () => {
  const chain = Array.from({ length: 15 }, (_, i) => `A${i + 1}`);
  const ctx = (level: number) => ({ initiator: "INIT", approvers: chain, level });
  it("initiator Approve goes to approver 1", () => {
    const lv = actingLevel(chain, "INIT", 1, ["INIT"]);
    expect(lv).toBe(0);
    expect(pickRecipients("approve", ctx(lv)).people).toEqual(["A1"]);
  });
  it("level 1 goes to level 2", () => {
    expect(pickRecipients("approve", ctx(actingLevel(chain, "A1", 1, ["INIT"]))).people).toEqual(["A2"]);
  });
  it("level 15 is final and goes to initiator", () => {
    expect(pickRecipients("approve", ctx(actingLevel(chain, "A15", 1, ["INIT"])))).toEqual({ people: ["INIT"], final: true });
  });
});

describe("clarification recipients", () => {
  const ctx = (level: number) => ({ initiator: "INIT", approvers: ["A1", "A2", "A3"], level });
  it("level 3 raiser → initiator + approvers 1,2", () => {
    expect(pickRecipients("clarification", ctx(3)).people).toEqual(["INIT", "A1", "A2"]);
  });
  it("level 1 raiser → initiator only", () => {
    expect(pickRecipients("clarification", ctx(1)).people).toEqual(["INIT"]);
  });
});

import { renderWorkflowMailHtml as renderSig } from "./workflow-mail.server";
describe("workflow mail signature", () => {
  const base = { action: "reject" as const, final: false, heading: "Rejected", label: "Rejected", enfaNo: "1", actor: "A", comment: "", date: new Date("2026-10-22T10:00:00Z") };
  it("signs and copyrights as Anumati while preserving Regards", () => {
    const h = renderSig({ ...base, senderName: "Ramky <ENFA>" });
    expect(h).toContain("Regards,");
    expect(h).toContain('font-size:16px">Anumati</p>');
    expect(h).toContain("2026 Anumati. All rights reserved.");
  });
  it("keeps the Anumati signature when the configured sender is blank", () => {
    const h = renderSig({ ...base, senderName: " " });
    expect(h).toContain('font-size:16px">Anumati</p>');
    expect(h).toContain("2026 Anumati. All rights reserved.");
  });
});

import { savedChainIds, pickRecipients as pick2 } from "./workflow-mail.server";
it("saved dynamic chain routes initiator's submit to the first selected approver", () => {
  const chain = savedChainIds([{ level: 1, userId: "9003" }, { level: 2, userId: "9005" }]);
  expect(chain).toEqual(["9003", "9005"]);
  expect(pick2("approve", { initiator: ["PRADEEP"], approvers: chain.map((c) => [c]), level: 0 }).people).toEqual(["9003"]);
  expect(pick2("approve", { initiator: ["PRADEEP"], approvers: chain.map((c) => [c]), level: 1 }).people).toEqual(["9005"]);
});

it("saved dynamic chain: final approval, reject and back mail the initiator", () => {
  const ctx = { initiator: ["PRADEEP"], approvers: savedChainIds([{ userId: "9003" }, { userId: "9005" }]).map((c) => [c]) };
  expect(pick2("approve", { ...ctx, level: 2 }).people).toEqual(["PRADEEP"]);
  expect(pick2("reject", { ...ctx, level: 1 }).people).toEqual(["PRADEEP"]);
  expect(pick2("back_to_initiator", { ...ctx, level: 2 }).people).toEqual(["PRADEEP"]);
});

import { dynamicChainIds } from "./sap-dynamic-approvers";
describe("SAP dynamic approvers drive routing", () => {
  const chain = dynamicChainIds([{ nfaNo: "100190", levels: [
    { level: 1, designation: "BU Head", userId: "D1" }, { level: 2, designation: "PH", userId: "D2" }] }], "100190");
  const c = { initiator: "INIT", approvers: chain, level: 1 } as any;
  it("level 1 approve emails dynamic approver 2", () => expect(pickRecipients("approve", c)).toEqual({ people: ["D2"], final: false }));
  it("last dynamic approver's approval emails the initiator", () => expect(pickRecipients("approve", { ...c, level: 2 })).toEqual({ people: ["INIT"], final: true }));
});

import { mergeResolved as _merge } from "./workflow-mail.server";
describe("reject: initiator read before SAP rejects", () => {
  it("keeps the pre-reject initiator when SAP no longer returns it", () => {
    const r = _merge(
      { context: { initiator: ["KVVK"], approvers: [["9001"]], level: 1 }, source: "initiator:sap" },
      { context: { initiator: [], approvers: [], level: 1 }, source: "none" },
    );
    expect(r.context.initiator).toEqual(["KVVK"]);
    expect(r.source).toBe("initiator:sap");
  });
  it("uses the later lookup when the earlier one found no initiator", () => {
    const r = _merge(
      { context: { initiator: [], approvers: [] }, source: "none" },
      { context: { initiator: ["KVVK"], approvers: [] }, source: "initiator:saved" },
    );
    expect(r.context.initiator).toEqual(["KVVK"]);
  });
});
