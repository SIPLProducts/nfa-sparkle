/** Shared, bounded presentation values retained by Word paste and the editor schema. */
export const PARAGRAPH_STYLES = [
  "margin-top", "margin-bottom", "margin-left", "margin-right", "text-indent", "line-height",
] as const;
export const LIST_STYLES = ["list-style-type", "margin-left", "padding-left"] as const;

export function safeRichTextStyle(property: string, value: string): string | null {
  const v = value.trim().toLowerCase();
  if (/url\s*\(|expression|[<>\\]|!important/.test(v)) return null;
  if (property === "list-style-type") {
    return /^(disc|circle|square|decimal|lower-alpha|upper-alpha|lower-roman|upper-roman)$/.test(v) ? v : null;
  }
  if (property === "text-align") return /^(left|right|center|justify|start|end)$/.test(v) ? v : null;
  if (property === "line-height" && v === "normal") return v;
  const match = v.match(/^(-?\d+(?:\.\d+)?)(px|pt|in|cm|mm|em|rem|%)?$/);
  if (!match) return null;
  const number = Number(match[1]);
  const unit = match[2] ?? "";
  if (number < 0 && property !== "text-indent") return null;
  if (!unit && number !== 0) return property === "line-height" && number >= 0.5 && number <= 5 ? v : null;
  const max = unit === "in" ? 6 : unit === "cm" ? 15 : unit === "mm" ? 150 : unit === "em" || unit === "rem" ? 30 : unit === "%" ? 300 : 600;
  return Math.abs(number) <= max ? v : null;
}
