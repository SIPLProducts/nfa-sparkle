import { describe, expect, it } from "vitest";
import type { SapReportFilters } from "@/lib/sap-api.functions";
import {
  REPORT_STATUS_OPTIONS,
  selectReportStatus,
  selectedReportStatus,
} from "./report-status";

const filters: SapReportFilters = {
  plant_from: "9000",
  plant_to: "9001",
  funct_from: "Z01",
  funct_to: "Z01",
  nfano_from: "100200",
  nfano_to: "100300",
  extra_from: "FI",
  extra_to: "FI",
  dat_from: "20261201",
  dat_to: "20261231",
  usrid_from: "1001",
  usrid_to: "9001",
  r_proc: "X",
  r_comp: "X",
  r_reje: "X",
  r_init: "X",
  r_clar: "X",
};

describe("Report status selection", () => {
  it.each(REPORT_STATUS_OPTIONS)("selects only $label and preserves every other filter", ({ key }) => {
    const result = selectReportStatus(filters, key);

    for (const option of REPORT_STATUS_OPTIONS) {
      expect(result[option.key]).toBe(option.key === key ? "X" : "");
    }
    expect(selectedReportStatus(result)).toBe(key);
    expect(result).toMatchObject({
      plant_from: "9000",
      plant_to: "9001",
      funct_from: "Z01",
      funct_to: "Z01",
      nfano_from: "100200",
      nfano_to: "100300",
      extra_from: "FI",
      extra_to: "FI",
      dat_from: "20261201",
      dat_to: "20261231",
      usrid_from: "1001",
      usrid_to: "9001",
    });
  });

  it("allows no selected status when all status fields are empty", () => {
    expect(selectedReportStatus({ ...filters, r_proc: "", r_comp: "", r_reje: "", r_init: "", r_clar: "" })).toBe("");
  });
});
