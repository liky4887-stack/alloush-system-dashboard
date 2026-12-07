// Load protection helpers: coalescing, jitter, in-flight de-duplication and
// retry with exponential backoff. Pure functions, no Supabase imports, so they
// are unit tested without a network.

export interface Coalescer {
  /** Request a run. Many calls inside the window collapse into one run. */
  (): void;
  cancel(): void;
}

/**
 * Trailing debounce with a max wait and random jitter.
 * - waitMs: quiet period before running.
 * - maxWaitMs: a constant stream of events still runs at least this often.
 * - jitterMs: random 0..jitterMs added, so many open clients do not refetch in the same instant.
 */
export function createCoalescer(
  fn: () => void,
  opts: { waitMs: number; maxWaitMs?: number; jitterMs?: number; random?: () => number } = { waitMs: 800 },
): Coalescer {
  const { waitMs, maxWaitMs = waitMs * 5, jitterMs = 0, random = Math.random } = opts;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let firstAt = 0;

  const run = () => {
    timer = null;
    firstAt = 0;
    fn();
  };

  const coalescer = (() => {
    const now = Date.now();
    if (timer === null) firstAt = now;
    else clearTimeout(timer);
    const jitter = jitterMs > 0 ? Math.floor(random() * jitterMs) : 0;
    const untilMax = Math.max(0, firstAt + maxWaitMs - now);
    timer = setTimeout(run, Math.min(waitMs + jitter, untilMax + jitter));
  }) as Coalescer;

  coalescer.cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    firstAt = 0;
  };
  return coalescer;
}

/**
 * Share one in-flight promise between concurrent callers with the same key.
 * A call made while one is running does not start a second request.
 */
export function createSingleFlight<T>() {
  const inflight = new Map<string, Promise<T>>();
  return (key: string, task: () => Promise<T>): Promise<T> => {
    const existing = inflight.get(key);
    if (existing) return existing;
    const p = task().finally(() => inflight.delete(key));
    inflight.set(key, p);
    return p;
  };
}

/** Delay for attempt n (0-based): base * 2^n, capped, with full jitter. */
export function backoffDelay(attempt: number, baseMs = 400, capMs = 8000, random: () => number = Math.random): number {
  const ceiling = Math.min(capMs, baseMs * 2 ** attempt);
  return Math.floor(random() * ceiling);
}

/** Retry a failing async task with exponential backoff and jitter. Throws the last error. */
export async function withBackoff<T>(
  task: () => Promise<T>,
  opts: { retries?: number; baseMs?: number; capMs?: number; sleep?: (ms: number) => Promise<void>; random?: () => number } = {},
): Promise<T> {
  const { retries = 3, baseMs = 400, capMs = 8000, random = Math.random } = opts;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await task();
    } catch (e) {
      lastErr = e;
      if (attempt < retries) await sleep(backoffDelay(attempt, baseMs, capMs, random));
    }
  }
  throw lastErr;
}
