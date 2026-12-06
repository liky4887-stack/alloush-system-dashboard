import { describe, it, expect } from 'vitest';
import { normalizeRig, ALL_RIGS } from '../rigs';
import { buildRouteStops } from '../travel';
import { weeklyExpiryBuckets } from '../stats';

describe('normalizeRig', () => {
  it('maps every Laheeb spelling to LAHEEB', () => {
    for (const v of ['ساحة اللهيب', 'الهيب', 'لهيب', 'laheeb', 'LAHEEB', 'Laheeb']) {
      expect(normalizeRig(v)).toBe('LAHEEB');
    }
  });
  it('maps empty values to UNASSIGNED', () => {
    expect(normalizeRig('')).toBe('UNASSIGNED');
    expect(normalizeRig('   ')).toBe('UNASSIGNED');
    expect(normalizeRig(null)).toBe('UNASSIGNED');
    expect(normalizeRig(undefined)).toBe('UNASSIGNED');
  });
  it('keeps known rigs untouched and trims whitespace', () => {
    for (const r of ALL_RIGS) expect(normalizeRig(r)).toBe(r);
    expect(normalizeRig(' B7 ')).toBe('B7');
  });
});

describe('buildRouteStops', () => {
  it('skips Tunis for car travel', () => {
    expect(buildRouteStops('car', 'B2', 'بنغازي')).toEqual(['الهيب', 'طرابلس', 'بنغازي']);
  });
  it('skips Tunis for Laheeb-based staff whatever the spelling', () => {
    expect(buildRouteStops('fly', 'ساحة اللهيب', 'مصر')).toEqual(['الهيب', 'طرابلس', 'مصر']);
    expect(buildRouteStops('fly', 'LAHEEB', 'مصر')).toEqual(['الهيب', 'طرابلس', 'مصر']);
  });
  it('routes international flights through Tunis', () => {
    expect(buildRouteStops('fly', 'B2', 'تونس')).toEqual(['الهيب', 'طرابلس', 'تونس', 'تونس']);
    expect(buildRouteStops('road_half_fly', 'B5', 'مصر')).toEqual(['الهيب', 'طرابلس', 'تونس', 'مصر']);
  });
});

describe('weeklyExpiryBuckets', () => {
  const day = 86400000;
  const now = Date.UTC(2026, 11, 6);
  const iso = (offsetDays: number) => new Date(now + offsetDays * day).toISOString();
  it('buckets the next 4 weeks and ignores the rest', () => {
    const emps = [
      { auth_expiry_date: iso(0) },
      { auth_expiry_date: iso(6) },
      { auth_expiry_date: iso(7) },
      { auth_expiry_date: iso(20) },
      { auth_expiry_date: iso(27) },
      { auth_expiry_date: iso(28) },   // outside the window
      { auth_expiry_date: iso(-1) },   // already expired
      { auth_expiry_date: '' },        // empty
      { auth_expiry_date: 'not-a-date' },
      {},
    ];
    expect(weeklyExpiryBuckets(emps, 'auth_expiry_date', now)).toEqual([2, 1, 1, 1]);
  });
  it('returns zeros for empty input', () => {
    expect(weeklyExpiryBuckets([], 'health_cert_expiry_date')).toEqual([0, 0, 0, 0]);
  });
});
