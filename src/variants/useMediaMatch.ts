import { useCallback, useSyncExternalStore } from 'react';

export const COMPACT_RENDERING = '(max-width: 767px), (hover: none) and (pointer: coarse)';

export function useMediaMatch(query: string) {
  const subscribe = useCallback((change: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, [query]);
  const read = useCallback(() => window.matchMedia(query).matches, [query]);
  return useSyncExternalStore(subscribe, read, () => false);
}
