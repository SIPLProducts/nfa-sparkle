import { describe, expect, it } from "vitest";
import { formatApproverTime } from "@/components/document/EnfaDocument";

describe("Approval Preview API time formatting", () => {
  it("formats compact API time without substituting a clock value", () => {
    expect(formatApproverTime("160241")).toBe("16:02:41");
    expect(formatApproverTime("16:01:20")).toBe("16:01:20");
    expect(formatApproverTime("16:02:07")).toBe("16:02:07");
  });
  it("leaves missing and zero API times empty", () => {
    expect(formatApproverTime(undefined)).toBe("");
    expect(formatApproverTime("")).toBe("");
    expect(formatApproverTime("000000")).toBe("");
    expect(formatApproverTime("00:00:00")).toBe("");
  });
});