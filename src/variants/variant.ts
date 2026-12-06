export type Variant = 'a' | 'b' | 'c' | 'o';

// Local look trials: open the app with ?v=a, ?v=b or ?v=c. No param = the current look.
export const VARIANT: Variant | null = (() => {
  if (typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get('v');
  return v === 'a' || v === 'b' || v === 'c' || v === 'o' ? v : null;
})();
