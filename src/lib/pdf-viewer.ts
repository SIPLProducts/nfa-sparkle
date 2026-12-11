/** Browser-only loader shared by SAP PDF readers. Vite emits matching decoder assets. */
export async function loadViewerPdf(bytes: Uint8Array) {
  const [pdfjs, worker, jbig2, openjpeg, qcms] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    import("pdfjs-dist/wasm/jbig2.wasm?url"),
    import("pdfjs-dist/wasm/openjpeg.wasm?url"),
    import("pdfjs-dist/wasm/qcms_bg.wasm?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const assets: Record<string, string> = {
    "jbig2.wasm": jbig2.default,
    "openjpeg.wasm": openjpeg.default,
    "qcms_bg.wasm": qcms.default,
  };
  // PDF.js normally appends an un-hashed filename to wasmUrl. A factory maps
  // requests to Vite's emitted URLs instead, in both preview and self-hosted releases.
  class ViewerBinaryDataFactory {
    async fetch({ kind, filename }: { kind: string; filename: string }) {
      const url = kind === "wasmUrl" ? assets[filename] : undefined;
      if (!url) throw new Error(`Unsupported PDF resource: ${filename}`);
      const response = await fetch(url);
      if (!response.ok) throw new Error("The PDF image decoder could not be loaded.");
      return new Uint8Array(await response.arrayBuffer());
    }
  }
  return pdfjs.getDocument({
    data: bytes,
    BinaryDataFactory: ViewerBinaryDataFactory,
    useWorkerFetch: false,
    stopAtErrors: true,
  });
}