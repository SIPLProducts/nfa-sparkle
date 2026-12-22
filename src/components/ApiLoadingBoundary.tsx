import { useInsertionEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";
import { createApiLoadingStore, installApiLoading } from "@/lib/api-loading";

export function ApiLoadingBoundary({ children }: { children: ReactNode }) {
  const [store] = useState(createApiLoadingStore);
  const pending = useSyncExternalStore(store.subscribe, store.getSnapshot, () => 0);
  const overlay = useRef<HTMLDivElement>(null);

  // Install before child layout/passive effects without suppressing server-rendered content.
  useInsertionEffect(() => {
    const uninstall = installApiLoading(window, store, window.location.origin, import.meta.env.VITE_SUPABASE_URL ?? "");
    return uninstall;
  }, [store]);

  useLayoutEffect(() => {
    if (!pending || !overlay.current) return;
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const saved = new Map<HTMLElement, boolean>();
    const makeInert = () => {
      for (const child of document.body.children) {
        if (child instanceof HTMLElement && child !== overlay.current && !saved.has(child)) {
          saved.set(child, child.inert);
          child.inert = true;
        }
      }
    };
    makeInert();
    const observer = new MutationObserver(makeInert);
    observer.observe(document.body, { childList: true });
    const blockKey = (event: KeyboardEvent) => { event.preventDefault(); event.stopImmediatePropagation(); };
    document.addEventListener("keydown", blockKey, true);
    document.addEventListener("keyup", blockKey, true);
    return () => {
      observer.disconnect();
      document.removeEventListener("keydown", blockKey, true);
      document.removeEventListener("keyup", blockKey, true);
      saved.forEach((inert, element) => { element.inert = inert; });
      if (active?.isConnected && !active.closest('[inert]')) active.focus({ preventScroll: true });
    };
  }, [pending > 0]);

  return <>
    {children}
    {pending > 0 && createPortal(
      <div ref={overlay} role="status" aria-live="polite" aria-label="Loading API response" aria-busy="true"
        className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-background/60 cursor-wait"
        style={{ pointerEvents: "auto" }}>
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-8 py-6 text-foreground shadow-lg">
          <Loader2 aria-hidden="true" className="h-10 w-10 animate-spin motion-reduce:animate-none text-primary" />
          <span className="text-sm font-medium">Loading…</span>
        </div>
      </div>, document.body)}
  </>;
}