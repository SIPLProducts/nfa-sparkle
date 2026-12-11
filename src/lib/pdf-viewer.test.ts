import { afterEach, describe, expect, it, vi } from "vitest";
import { loadViewerPdf } from "./pdf-viewer";

const { getDocument, workerOptions } = vi.hoisted(() => ({
  getDocument: vi.fn((options) => ({ options })),
  workerOptions: { workerSrc: "" },
}));
vi.mock("pdfjs-dist", () => ({ getDocument, GlobalWorkerOptions: workerOptions }));
vi.mock("pdfjs-dist/build/pdf.worker.min.mjs?url", () => ({ default: "/assets/pdf.worker.hash.mjs" }));
vi.mock("pdfjs-dist/wasm/jbig2.wasm?url", () => ({ default: "/assets/jbig2.hash.wasm" }));
vi.mock("pdfjs-dist/wasm/openjpeg.wasm?url", () => ({ default: "/assets/openjpeg.hash.wasm" }));
vi.mock("pdfjs-dist/wasm/qcms_bg.wasm?url", () => ({ default: "/assets/qcms.hash.wasm" }));

afterEach(() => vi.unstubAllGlobals());

describe("SAP PDF decoder loading", () => {
  it("uses the installed worker, preserves PDF bytes, and rejects silent decode failures", async () => {
    const bytes = new Uint8Array([37, 80, 68, 70]);
    await loadViewerPdf(bytes);
    expect(workerOptions.workerSrc).toBe("/assets/pdf.worker.hash.mjs");
    expect(getDocument).toHaveBeenLastCalledWith(expect.objectContaining({ data: bytes, useWorkerFetch: false, stopAtErrors: true }));
  });

  it.each([
    ["jbig2.wasm", "/assets/jbig2.hash.wasm"],
    ["openjpeg.wasm", "/assets/openjpeg.hash.wasm"],
    ["qcms_bg.wasm", "/assets/qcms.hash.wasm"],
  ])("loads %s from its emitted asset URL", async (filename, url) => {
    const fetcher = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3])));
    vi.stubGlobal("fetch", fetcher);
    await loadViewerPdf(new Uint8Array());
    const options = getDocument.mock.calls.at(-1)?.[0];
    const factory = new options.BinaryDataFactory();
    expect(await factory.fetch({ kind: "wasmUrl", filename })).toEqual(new Uint8Array([1, 2, 3]));
    expect(fetcher).toHaveBeenCalledWith(url);
  });

  it("reports an unavailable decoder rather than accepting an error page as binary data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("missing", { status: 404 })));
    await loadViewerPdf(new Uint8Array());
    const options = getDocument.mock.calls.at(-1)?.[0];
    await expect(new options.BinaryDataFactory().fetch({ kind: "wasmUrl", filename: "jbig2.wasm" })).rejects.toThrow("could not be loaded");
  });
});