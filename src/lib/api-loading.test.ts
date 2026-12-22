import { describe, expect, it, vi } from "vitest";
import { createApiLoadingStore, installApiLoading, isApplicationApi } from "./api-loading";

const origin = "https://portal.test";
const cloud = "https://cloud.test";

describe("API request loading", () => {
  it.each(["/api/public/enfa-approval", "/_serverFn/abc", "https://cloud.test/rest/v1/profiles", "https://cloud.test/auth/v1/token", "https://cloud.test/storage/v1/object/x"])("includes %s", (url) => {
    expect(isApplicationApi(url, origin, cloud)).toBe(true);
  });
  it.each(["/logo.png", "/assets/main.js", "/decoder.wasm", "https://analytics.test/api/event", "https://cloud.test/logo.png", "https://other.test/api/test"])("excludes %s", (url) => {
    expect(isApplicationApi(url, origin, cloud)).toBe(false);
  });
  it("handles Request and URL inputs", () => {
    expect(isApplicationApi(new Request(`${origin}/api/test`), origin, cloud)).toBe(true);
    expect(isApplicationApi(new URL(`${origin}/api/test`), origin, cloud)).toBe(true);
  });
  it.each([false, true])("keeps overlapping requests pending in either completion order (%s)", async (reverse) => {
    const store = createApiLoadingStore();
    const finish: Array<(value: Response) => void> = [];
    const target = { fetch: vi.fn(() => new Promise<Response>((resolve) => finish.push(resolve))) as typeof fetch };
    installApiLoading(target, store, origin, cloud);
    const first = target.fetch("/api/first");
    const second = target.fetch("/api/second");
    expect(store.getSnapshot()).toBe(2);
    finish[reverse ? 1 : 0]!(new Response("one"));
    await (reverse ? second : first);
    await vi.waitFor(() => expect(store.getSnapshot()).toBe(1));
    finish[reverse ? 0 : 1]!(new Response("two"));
    await (reverse ? first : second);
    await vi.waitFor(() => expect(store.getSnapshot()).toBe(0));
  });
  it.each([200, 500, 204])("releases completed HTTP %s responses unchanged", async (status) => {
    const store = createApiLoadingStore();
    const response = new Response(status === 204 ? null : "original", { status });
    const target = { fetch: vi.fn(async () => response) as typeof fetch };
    installApiLoading(target, store, origin, cloud);
    const received = await target.fetch("/api/test");
    expect(received).toBe(response);
    expect(await received.text()).toBe(status === 204 ? "" : "original");
    await vi.waitFor(() => expect(store.getSnapshot()).toBe(0));
  });
  it.each([new TypeError("network failed"), new DOMException("cancelled", "AbortError")])("releases rejected requests without changing the error", async (error) => {
    const store = createApiLoadingStore();
    const target = { fetch: vi.fn(async () => { throw error; }) as typeof fetch };
    installApiLoading(target, store, origin, cloud);
    await expect(target.fetch("/api/test")).rejects.toBe(error);
    expect(store.getSnapshot()).toBe(0);
  });
  it("waits for body completion, not just headers, without consuming the original", async () => {
    const store = createApiLoadingStore();
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const response = new Response(new ReadableStream({ start(c) { controller = c; } }));
    const target = { fetch: vi.fn(async () => response) as typeof fetch };
    installApiLoading(target, store, origin, cloud);
    const received = await target.fetch("/api/test");
    controller.enqueue(new TextEncoder().encode("content"));
    expect(store.getSnapshot()).toBe(1);
    controller.close();
    expect(await received.text()).toBe("content");
    await vi.waitFor(() => expect(store.getSnapshot()).toBe(0));
  });
  it("releases a failed response body", async () => {
    const store = createApiLoadingStore();
    let controller!: ReadableStreamDefaultController;
    const response = new Response(new ReadableStream({ start(c) { controller = c; } }));
    const target = { fetch: vi.fn(async () => response) as typeof fetch };
    installApiLoading(target, store, origin, cloud);
    await target.fetch("/api/test");
    controller.error(new Error("body failed"));
    await vi.waitFor(() => expect(store.getSnapshot()).toBe(0));
  });
  it("passes excluded requests unchanged and restores transport on cleanup", async () => {
    const store = createApiLoadingStore();
    const original = vi.fn(async () => new Response("asset"));
    const target = { fetch: original as typeof fetch };
    const uninstall = installApiLoading(target, store, origin, cloud);
    const init = { method: "POST", headers: { "x-test": "unchanged" } };
    await target.fetch("/logo.png", init);
    expect(original).toHaveBeenCalledExactlyOnceWith("/logo.png", init);
    expect(store.getSnapshot()).toBe(0);
    uninstall();
    expect(target.fetch).toBe(original);
    const uninstallAgain = installApiLoading(target, store, origin, cloud);
    await target.fetch("/api/test");
    expect(original).toHaveBeenCalledTimes(2);
    uninstallAgain();
    expect(store.getSnapshot()).toBe(0);
  });
  it("releases each entry once and notifies subscribers", () => {
    const store = createApiLoadingStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    const finish = store.begin();
    finish(); finish();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(store.getSnapshot()).toBe(0);
    unsubscribe(); store.begin();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});