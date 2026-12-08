/**
 * Parses SAP JSON text, tolerating raw control characters and a reply that was
 * cut off part-way through an array (keeps every complete record before the cut).
 * Returns undefined when nothing usable can be recovered.
 */
export function parseSapJsonLenient(text: string): unknown {
  const raw = text.replace(/^\uFEFF/, "").trim();
  if (!raw) return undefined;
  const attempts = [raw, raw.replace(/[\u0000-\u001F\u007F]/g, " ")];
  for (const candidate of attempts) {
    try {
      return JSON.parse(candidate);
    } catch {
      /* try the next repair */
    }
  }
  const cleaned = attempts[1] ?? raw;
  if (!cleaned.startsWith("[")) return undefined;
  // Truncated array: close it after the last complete top-level record.
  let depth = 0;
  let inString = false;
  let escaped = false;
  let lastComplete = -1;
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{" || ch === "[") depth++;
    else if (ch === "}" || ch === "]") {
      depth--;
      if (depth === 1 && ch === "}") lastComplete = i;
    }
  }
  if (lastComplete < 0) return undefined;
  try {
    return JSON.parse(`${cleaned.slice(0, lastComplete + 1)}]`);
  } catch {
    return undefined;
  }
}

/** True when a notice text is really a raw data dump that should not be shown to users. */
export function looksLikeRawData(text: string): boolean {
  const t = text.trim();
  return t.startsWith("[") || t.startsWith("{") || t.length > 300;
}
