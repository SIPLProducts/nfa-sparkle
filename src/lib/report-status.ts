import type { SapReportFilters } from "@/lib/sap-api.functions";

export const REPORT_STATUS_OPTIONS = [
  { key: "r_proc", label: "In Process" },
  { key: "r_comp", label: "Completed" },
  { key: "r_reje", label: "Rejected" },
  { key: "r_init", label: "Back to Initiator" },
  { key: "r_clar", label: "Requested Clarification" },
] as const;

export type ReportStatusKey = (typeof REPORT_STATUS_OPTIONS)[number]["key"];

export function selectedReportStatus(filters: SapReportFilters): ReportStatusKey | "" {
  return REPORT_STATUS_OPTIONS.find(({ key }) => filters[key] === "X")?.key ?? "";
}

export function selectReportStatus(
  filters: SapReportFilters,
  selected: ReportStatusKey,
): SapReportFilters {
  return {
    ...filters,
    r_proc: selected === "r_proc" ? "X" : "",
    r_comp: selected === "r_comp" ? "X" : "",
    r_reje: selected === "r_reje" ? "X" : "",
    r_init: selected === "r_init" ? "X" : "",
    r_clar: selected === "r_clar" ? "X" : "",
  };
}
