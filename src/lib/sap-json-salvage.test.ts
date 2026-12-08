import { describe, expect, it } from "vitest";
import { looksLikeRawData, parseSapJsonLenient } from "./sap-json-salvage";

describe("parseSapJsonLenient", () => {
  it("parses valid JSON unchanged", () => {
    expect(parseSapJsonLenient('[{"PSPNR":"9063"}]')).toEqual([{ PSPNR: "9063" }]);
  });

  it("tolerates raw line breaks inside SAP values", () => {
    expect(parseSapJsonLenient('[{"FUNCT":"FINANCE\nITEMS"}]')).toEqual([{ FUNCT: "FINANCE ITEMS" }]);
  });

  it("keeps every complete chain from a reply cut off part-way", () => {
    const cut = '[ { "PSPNR": "9063", "FUNCT": "A" }, { "PSPNR": "9065", "FUNCT": "B" }, { "PSPNR": "9061", "FUN';
    expect(parseSapJsonLenient(cut)).toEqual([
      { PSPNR: "9063", FUNCT: "A" },
      { PSPNR: "9065", FUNCT: "B" },
    ]);
  });

  it("returns undefined for plain text", () => {
    expect(parseSapJsonLenient("No data found")).toBeUndefined();
  });
});

describe("looksLikeRawData", () => {
  it("flags JSON dumps but not short messages", () => {
    expect(looksLikeRawData('[ { "MANDT": "300" } ]')).toBe(true);
    expect(looksLikeRawData("No approval chains found")).toBe(false);
  });
});
