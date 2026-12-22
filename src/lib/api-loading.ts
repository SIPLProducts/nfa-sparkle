/** Independent releases keep overlapping requests from hiding each other's spinner. */
export function createApiLoadingStore() {
  const pending = new Set<object>();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  return {
    getSnapshot: () => pending.size,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    begin: () => {
      const entry = {};
      pending.add(entry);
      notify();
      return () => { if (pending.delete(entry)) notify(); };
    },
    clear: () => { pending.clear(); notify(); },
  };
}

export type ApiLoadingStore = ReturnType<typeof createApiLoadingStore>;

export function isApplicationApi(input: RequestInfo | URL, origin: string, cloudUrl: string): boolean {
  try {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, origin);
    if (url.origin === origin && /^\/(api\/|_serverFn\/)/.test(url.pathname)) return true;
    return !!cloudUrl && url.origin === new URL(cloudUrl).origin && /^\/(rest\/v1|auth\/v1|storage\/v1|functions\/v1)(\/|$)/.test(url.pathname);
  } catch { return false; }
}

/** Observe a clone, never consume or replace the response passed to the caller. */
async function observeBody(response: Response, release: () => void) {
  try {
    const reader = response.clone().body?.getReader();
    if (reader) {
      try { while (!(await reader.read()).done) { /* drain without retaining bytes */ } }
      finally { reader.releaseLock(); }
    }
  } catch { /* Body failures remain owned by the original caller. */ }
  finally { release(); }
}

export function installApiLoading(target: { fetch: typeof fetch }, store: ApiLoadingStore, origin: string, cloudUrl: string) {
  const original = target.fetch;
  const tracked: typeof fetch = async (input, init) => {
    if (!isApplicationApi(input, origin, cloudUrl)) return original.call(target, input, init);
    const release = store.begin();
    try {
      const response = await original.call(target, input, init);
      void observeBody(response, release);
      return response;
    } catch (error) { release(); throw error; }
  };
  target.fetch = tracked;
  return () => {
    if (target.fetch === tracked) target.fetch = original;
    store.clear();
  };
}