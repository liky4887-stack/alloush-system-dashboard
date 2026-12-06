import { normalizeRig } from './rigs';
import type { TravelMode } from '@/types';

// Every approved vacation routes through Al-Haeeb field, then Tripoli.
// International travel adds Tunis, unless the employee goes by car or
// is already based at Laheeb yard.
export function buildRouteStops(travelMode: TravelMode, rig: string | null | undefined, destination: string): string[] {
  if (travelMode === 'car' || normalizeRig(rig) === 'LAHEEB') {
    return ['الهيب', 'طرابلس', destination];
  }
  return ['الهيب', 'طرابلس', 'تونس', destination];
}
