const MAX_DELAY_MS = 10_000;

interface Options {
  signal?: AbortSignal;
  /** Called once, after a few failed attempts, so the UI can explain the wait. */
  onSlow?: () => void;
}

/**
 * GET JSON, retrying until the server answers successfully. Pages keep their skeleton loader
 * up while this is pending (e.g. while the database wakes from idle suspend).
 */
export async function fetchJsonWithRetry<T = any>(url: string, { signal, onSlow }: Options = {}): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal, cache: 'no-store' });
      // A 4xx will not fix itself, so hand it back instead of retrying.
      if (res.status < 500) return await res.json();
    } catch (e) {
      if (signal?.aborted) throw e;
    }
    if (attempt === 3) onSlow?.();
    await new Promise(r => setTimeout(r, Math.min(1000 * 2 ** (attempt - 1), MAX_DELAY_MS)));
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  }
}
