import logo from "@/assets/anumati-email-logo.png.asset.json";

export const WORKFLOW_LOGO_URL = new URL(logo.url, "https://enfa.siplproducts.com").href;
export const WORKFLOW_LOGO_CID = "anumati-logo@notification";
const MAX_IMAGE_BYTES = 256 * 1024;
export interface InlineEmailImage {
  filename: string;
  content: string;
  encoding: "base64";
  contentType: "image/png";
  contentDisposition: "inline";
  cid: string;
}

/** One bounded request per message. Recipients need no access to the asset host. */
export async function prepareWorkflowEmailImage<T extends { html: string }>(mail: T, fetchImage: typeof fetch = fetch) {
  try {
    const response = await fetchImage(WORKFLOW_LOGO_URL, { signal: AbortSignal.timeout(4000) });
    if (!response.ok || !response.body) throw new Error("Logo asset unavailable");
    if (Number(response.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES) {
      await response.body.cancel();
      throw new Error("Logo exceeds image limit");
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > MAX_IMAGE_BYTES) throw new Error("Logo exceeds image limit");
        chunks.push(value);
      }
    } finally { await reader.cancel(); reader.releaseLock(); }
    const bytes = Buffer.concat(chunks, length);
    if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error("Logo is not a PNG");
    const attachments: InlineEmailImage[] = [{ filename: "anumati-logo.png", content: bytes.toString("base64"), encoding: "base64", contentType: "image/png", contentDisposition: "inline", cid: WORKFLOW_LOGO_CID }];
    return { ...mail, html: mail.html.replace(`src="${WORKFLOW_LOGO_URL}"`, `src="cid:${WORKFLOW_LOGO_CID}"`), attachments, logoFailure: "", logoStatus: "inline" as const };
  } catch (error) {
    // Keep existing email delivery even when the asset host cannot be reached.
    console.warn("[workflow-mail] inline logo unavailable; using external-image fallback");
    const logoFailure = error instanceof Error && error.name === "TimeoutError" ? "timeout" : error instanceof Error && error.message === "Logo exceeds image limit" ? "oversized" : error instanceof Error && error.message === "Logo is not a PNG" ? "invalid-png" : "unavailable";
    return { ...mail, attachments: [] as InlineEmailImage[], logoFailure, logoStatus: "fallback" as const };
  }
}
