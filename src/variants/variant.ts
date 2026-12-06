export type Variant = 'a' | 'b' | 'c' | 'o';

// Look trials: open the app with ?v=a, ?v=b or ?v=o. No param (or an unknown
// value) = hybrid C, the current look. The pre-hybrid warm-room look is no
// longer reachable (?v=o is the navy re-tint of that layout).
export const VARIANT: Variant | null = (() => {
  if (typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get('v');
  return v === 'a' || v === 'b' || v === 'o' ? v : 'c';
})();
