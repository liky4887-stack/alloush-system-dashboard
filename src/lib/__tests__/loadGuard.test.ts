import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createCoalescer, createSingleFlight, backoffDelay, withBackoff } from '../loadGuard';

describe('createCoalescer', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('collapses a burst into one run', () => {
    const fn = vi.fn();
    const c = createCoalescer(fn, { waitMs: 500 });
    for (let i = 0; i < 20; i++) { c(); vi.advanceTimersByTime(100); }
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    expect(fn).toHaveBeenCalledTimes(1);
  });
  it('still runs under constant traffic after maxWait', () => {
    const fn = vi.fn();
    const c = createCoalescer(fn, { waitMs: 500, maxWaitMs: 2000 });
    for (let i = 0; i < 60; i++) { c(); vi.advanceTimersByTime(100); }
    expect(fn.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
  it('adds jitter and can be cancelled', () => {
    const fn = vi.fn();
    const c = createCoalescer(fn, { waitMs: 100, jitterMs: 400, random: () => 0.5 });
    c();
    vi.advanceTimersByTime(299);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    c(); c.cancel();
    vi.advanceTimersByTime(5000);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('createSingleFlight', () => {
  it('shares one in-flight task per key and allows a new one afterwards', async () => {
    const sf = createSingleFlight<number>();
    const task = vi.fn(async () => 7);
    const [a, b] = await Promise.all([sf('k', task), sf('k', task)]);
    expect([a, b]).toEqual([7, 7]);
    expect(task).toHaveBeenCalledTimes(1);
    await sf('k', task);
    expect(task).toHaveBeenCalledTimes(2);
  });
  it('does not share across keys', async () => {
    const sf = createSingleFlight<number>();
    const task = vi.fn(async () => 1);
    await Promise.all([sf('a', task), sf('b', task)]);
    expect(task).toHaveBeenCalledTimes(2);
  });
});

describe('backoff', () => {
  it('grows exponentially and is capped', () => {
    expect(backoffDelay(0, 400, 8000, () => 0.999)).toBeLessThan(400);
    expect(backoffDelay(3, 400, 8000, () => 0.999)).toBeLessThan(3200);
    expect(backoffDelay(10, 400, 8000, () => 0.999)).toBeLessThan(8000);
    expect(backoffDelay(2, 400, 8000, () => 0)).toBe(0);
  });
  it('retries then succeeds', async () => {
    let n = 0;
    const sleep = vi.fn(async () => {});
    const r = await withBackoff(async () => { if (++n < 3) throw new Error('x'); return 'ok'; }, { retries: 3, sleep });
    expect(r).toBe('ok');
    expect(sleep).toHaveBeenCalledTimes(2);
  });
  it('throws the last error when retries run out', async () => {
    await expect(withBackoff(async () => { throw new Error('boom'); }, { retries: 2, sleep: async () => {} })).rejects.toThrow('boom');
  });
});
