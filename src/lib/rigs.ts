// Single source of truth for rig ids and rig-name normalisation.
// Older code normalised rig names in four places with slightly different
// Arabic spellings; everything now funnels through normalizeRig.

export const ALL_RIGS = ['B2', 'B3', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10', 'B11', 'LAHEEB', 'UNASSIGNED'] as const;

const LAHEEB_ALIASES = new Set(['ساحة اللهيب', 'الهيب', 'لهيب', 'laheeb', 'LAHEEB', 'Laheeb']);

export function normalizeRig(rig: string | null | undefined): string {
  const r = (rig ?? '').trim();
  if (!r) return 'UNASSIGNED';
  if (LAHEEB_ALIASES.has(r)) return 'LAHEEB';
  return r;
}
