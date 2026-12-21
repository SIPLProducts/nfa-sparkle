/** Email-only navigation helpers: never part of a SAP payload. */
export function httpOrigin(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value.trim());
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password ? url.origin : "";
  } catch { return ""; }
}

export function applicationPortalOrigin(request: Request, configuredOrigin?: string): string {
  // An explicit deployment-controlled address wins when a proxy rewrites Host.
  const configured = httpOrigin(configuredOrigin);
  if (configured) return configured;
  const direct = httpOrigin(request.url);
  if (!direct) return "";
  const directUrl = new URL(direct);
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  // The deployed nginx overwrites these headers. Never let them introduce a
  // different host, even when the handler is reached without that proxy.
  if (host && /^[a-z0-9.\-:[\]]+$/i.test(host) && (proto === "http" || proto === "https")) {
    const forwarded = httpOrigin(`${proto}://${host}`);
    if (forwarded && new URL(forwarded).hostname === directUrl.hostname) return forwarded;
  }
  // Origin is caller-controlled, so it must never establish the email destination.
  return direct;
}

export function approvalApplicationLink(base: string | undefined, enfaNo: string, final: boolean): string {
  const origin = httpOrigin(base);
  if (!origin || !enfaNo.trim()) return "";
  const url = new URL(final ? "/nfa/my" : "/approvals", origin);
  url.searchParams.set("enfa", enfaNo.trim());
  return url.href;
}

/** Only internal paths survive sign-in; encoded network paths/backslashes are unsafe too. */
export function safePortalReturn(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return undefined;
  try {
    const decoded = decodeURIComponent(value);
    if (decoded.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(decoded)) return undefined;
    const url = new URL(value, "https://portal.invalid");
    if (url.origin !== "https://portal.invalid" || url.pathname === "/auth" || url.pathname.startsWith("/api/")) return undefined;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch { return undefined; }
}

export function applicationSearch(search: Record<string, unknown>): { enfa?: string } {
  const raw = search["enfa"];
  // TanStack parses plain numeric query values as numbers.
  const enfa = typeof raw === "number" && Number.isFinite(raw) ? String(raw) : raw;
  return typeof enfa === "string" && enfa.trim() ? { enfa: enfa.trim() } : {};
}

export function findApplication<T>(rows: T[], enfa: string, recordNumber: (row: T) => string): T | undefined {
  return rows.find((row) => recordNumber(row).trim() === enfa.trim());
}
