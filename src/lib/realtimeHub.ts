import { supabase, isSupabaseConfigured } from './supabase';
import { createCoalescer } from './loadGuard';

// One shared realtime channel per browser tab instead of one channel per screen.
// Each screen subscribes to a table with a callback; bursts of events are
// coalesced (with jitter) into one callback run, so a busy table does not make
// every open client refetch on every single row change.

export type WatchedTable = 'employees' | 'vacation_requests' | 'employee_requests' | 'health_cert_requests';
const TABLES: WatchedTable[] = ['employees', 'vacation_requests', 'employee_requests', 'health_cert_requests'];

type Listener = () => void;
const listeners = new Map<WatchedTable, Set<Listener>>();
let channel: ReturnType<typeof supabase.channel> | null = null;
let refs = 0;

function ensureChannel() {
  if (channel || !isSupabaseConfigured) return;
  let ch = supabase.channel('realtime-hub');
  for (const table of TABLES) {
    ch = ch.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
      listeners.get(table)?.forEach((l) => l());
    });
  }
  channel = ch.subscribe();
}

function releaseChannel() {
  if (refs === 0 && channel) {
    supabase.removeChannel(channel);
    channel = null;
  }
}

/**
 * Run `onChange` (debounced) when any of `tables` changes. Returns an unsubscribe function.
 * Defaults: 800 ms quiet period, at most 5 s delay under constant traffic, up to 700 ms jitter.
 */
export function watchTables(
  tables: WatchedTable[],
  onChange: () => void,
  opts: { waitMs?: number; maxWaitMs?: number; jitterMs?: number } = {},
): () => void {
  // A tab in the background does not refetch; it marks itself stale and refreshes once when shown again.
  let stale = false;
  const guarded = () => {
    if (typeof document !== 'undefined' && document.hidden) { stale = true; return; }
    onChange();
  };
  const onVisible = () => {
    if (stale && !document.hidden) { stale = false; onChange(); }
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);
  const run = createCoalescer(guarded, {
    waitMs: opts.waitMs ?? 800,
    maxWaitMs: opts.maxWaitMs ?? 5000,
    jitterMs: opts.jitterMs ?? 700,
  });
  for (const t of tables) {
    if (!listeners.has(t)) listeners.set(t, new Set());
    listeners.get(t)!.add(run);
  }
  refs += 1;
  ensureChannel();
  return () => {
    run.cancel();
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
    for (const t of tables) listeners.get(t)?.delete(run);
    refs -= 1;
    releaseChannel();
  };
}
