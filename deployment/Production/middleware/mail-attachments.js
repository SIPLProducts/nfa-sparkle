"use strict";

// Only a small inline PNG is accepted: no filesystem paths, remote URLs or raw MIME.
function inlineMailAttachments(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 1) throw new Error("Invalid inline image attachments");
  return value.map((a) => {
    if (!a || typeof a !== "object" || Object.keys(a).some((key) => !["filename", "content", "encoding", "contentType", "contentDisposition", "cid"].includes(key)) ||
        a.filename !== "anumati-logo.png" || a.cid !== "anumati-logo@notification" || a.encoding !== "base64" || a.contentType !== "image/png" || a.contentDisposition !== "inline" ||
        typeof a.content !== "string" || !a.content.length || a.content.length > 349528 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(a.content)) {
      throw new Error("Invalid inline image attachment");
    }
    const bytes = Buffer.from(a.content, "base64");
    if (bytes.length > 256 * 1024 || !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error("Invalid inline PNG image");
    return { filename: a.filename, content: a.content, encoding: "base64", contentType: "image/png", contentDisposition: "inline", cid: a.cid };
  });
}
module.exports = { inlineMailAttachments };
