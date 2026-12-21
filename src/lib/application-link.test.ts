import { describe, expect, it } from "vitest";
import { applicationPortalOrigin, applicationSearch, approvalApplicationLink, findApplication, httpOrigin, safePortalReturn } from "./application-link";

describe("approval application URLs", () => {
  it("uses the actual record number and next approver screen", () => {
    expect(approvalApplicationLink("https://enfa.siplproducts.com", "100066", false)).toBe("https://enfa.siplproducts.com/approvals?enfa=100066");
    expect(approvalApplicationLink("https://enfa.siplproducts.com", "100071", false)).toBe("https://enfa.siplproducts.com/approvals?enfa=100071");
  });
  it("sends completed applications to the initiator's existing screen in Quality", () => {
    expect(approvalApplicationLink("http://10.200.1.7:8081", "100066", true)).toBe("http://10.200.1.7:8081/nfa/my?enfa=100066");
  });
  it("encodes the number without letting it add URL parameters", () => {
    const url = new URL(approvalApplicationLink("https://portal.test", "A&B / 7", false));
    expect(url.searchParams.get("enfa")).toBe("A&B / 7");
    expect([...url.searchParams.keys()]).toEqual(["enfa"]);
  });
  it.each([undefined, "", "javascript:alert(1)", "https://user:password@portal.test"])("omits unsafe or missing origins: %s", (base) => {
    expect(approvalApplicationLink(base, "100066", false)).toBe("");
  });
  it("does not link an empty application number", () => expect(approvalApplicationLink("https://portal.test", " ", false)).toBe(""));
  it("does not allow the caller Origin to redirect official emails", () => {
    expect(applicationPortalOrigin(new Request("http://localhost:3000/api/public/enfa-approve", { headers: { origin: "https://enfa.siplproducts.com" } }))).toBe("http://localhost:3000");
  });
  it("uses forwarded addresses when the browser origin is absent", () => {
    expect(applicationPortalOrigin(new Request("http://10.200.1.7/api/public/enfa-approve", { headers: { "x-forwarded-host": "10.200.1.7:8081", "x-forwarded-proto": "http" } }))).toBe("http://10.200.1.7:8081");
  });
  it("uses deployment-controlled addresses when Host is rewritten", () => expect(applicationPortalOrigin(new Request("http://localhost:3000/api/public/enfa-approve"), "https://portal.test")).toBe("https://portal.test"));
  it("rejects forwarded hosts outside the request portal", () => expect(applicationPortalOrigin(new Request("https://portal.test/api/public/enfa-approve", { headers: { "x-forwarded-host": "evil.test", "x-forwarded-proto": "https", origin: "https://evil.test" } }))).toBe("https://portal.test"));
  it("falls back to the request address", () => expect(applicationPortalOrigin(new Request("https://portal.test/api/public/enfa-approve"))).toBe("https://portal.test"));
  it("rejects non-HTTP origins", () => expect(httpOrigin("data:text/html,hello")).toBe(""));
});

describe("safe return after sign-in", () => {
  it("retains the precise application screen and number", () => expect(safePortalReturn("/approvals?enfa=100071")).toBe("/approvals?enfa=100071"));
  it("retains initiator application URLs", () => expect(safePortalReturn("/nfa/my?enfa=100066")).toBe("/nfa/my?enfa=100066"));
  it.each(["https://evil.test", "//evil.test", "/%2fevil.test", "/\\evil.test", "/%5cevil.test", "/%0aevil.test", "/auth", "/api/public/enfa-approve", "%", undefined])("rejects unsafe return %s", (path) => expect(safePortalReturn(path)).toBeUndefined());
});

describe("exact authorized application selection", () => {
  const rows = [{ REFFLD: "100066" }, { REFFLD: "1000667" }, { REFFLD: "100071" }];
  it("matches the exact requested record", () => expect(findApplication(rows, "100066", (row) => row.REFFLD)).toBe(rows[0]));
  it("never selects another record when missing", () => expect(findApplication(rows, "10006", (row) => row.REFFLD)).toBeUndefined());
  it("only matches available authorized rows", () => expect(findApplication([], "100066", (row: { REFFLD: string }) => row.REFFLD)).toBeUndefined());
  it("accepts TanStack numeric query parsing", () => expect(applicationSearch({ enfa: 100071 })).toEqual({ enfa: "100071" }));
  it("reads the optional application parameter", () => expect(applicationSearch({ enfa: " 100066 " })).toEqual({ enfa: "100066" }));
  it("keeps normal screen navigation unchanged", () => expect(applicationSearch({})).toEqual({}));
  it("ignores invalid application parameter types", () => expect(applicationSearch({ enfa: ["100066"] })).toEqual({}));
});
