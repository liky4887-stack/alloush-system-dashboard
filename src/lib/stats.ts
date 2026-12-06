// Counts of documents expiring within the next 4 weeks, bucketed per week
// (0-6, 7-13, 14-20, 21-27 days). Pure so it can be unit-tested.
export function weeklyExpiryBuckets(
  employees: Partial<Record<'auth_expiry_date' | 'health_cert_expiry_date', string | null | undefined>>[],
  field: 'auth_expiry_date' | 'health_cert_expiry_date',
  now: number = Date.now()
): [number, number, number, number] {
  const out: [number, number, number, number] = [0, 0, 0, 0];
  for (const e of employees) {
    const iso = e[field];
    if (!iso) continue;
    const d = new Date(iso).getTime();
    if (isNaN(d)) continue;
    const days = Math.floor((d - now) / 86400000);
    if (days >= 0 && days < 28) out[Math.floor(days / 7)]++;
  }
  return out;
}
