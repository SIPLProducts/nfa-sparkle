import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { findApplication } from "./application-link";

describe.each(["_authed.approvals.tsx", "_authed.nfa.my.tsx"])("email navigation on %s", (route) => {
  it("selects the exact reference on the main screen without opening a dialog", () => {
    const source = readFileSync(new URL(`../routes/${route}`, import.meta.url), "utf8");
    const callback = source.match(/useEmailApplication\([^\n]+\(row, number\) => \{([\s\S]*?)\n  \}\);/)?.[1];
    expect(callback).toBeDefined();
    const rows = [{ REFFLD: "1002967" }, { REFFLD: "100296" }];
    const row = findApplication(rows, "100296", (item) => item.REFFLD);
    const setQ = vi.fn();
    const setSelected = vi.fn();
    const setPreviewOpen = vi.fn();
    const setEditOpen = vi.fn();
    const setDocsOpen = vi.fn();
    // Execute the actual route callback so reintroducing an automatic dialog fails.
    new Function("row", "number", "setQ", "setSelected", "setPreviewOpen", "setEditOpen", "setDocsOpen", callback!)(row, "100296", setQ, setSelected, setPreviewOpen, setEditOpen, setDocsOpen);
    expect(setQ).toHaveBeenCalledExactlyOnceWith("100296");
    expect(setSelected).toHaveBeenCalledExactlyOnceWith(rows[1]);
    expect(setPreviewOpen).not.toHaveBeenCalled();
    expect(setEditOpen).not.toHaveBeenCalled();
    expect(setDocsOpen).not.toHaveBeenCalled();
  });
});