// Shared option lists (moved out of the old data/mock.ts, which is gone).

export const NATIONALITIES = ['LIBYA', 'ALGERIAN', 'EGYPT', 'SYRIAN', 'TUNISIAN', 'MOROCCAN', 'OTHER'];

export const LIBYA_DESTINATIONS = ['الهيب', 'طرابلس', 'بنغازي'];
export const INTERNATIONAL_DESTINATIONS = ['تونس', 'الجزائر', 'مصر', 'سوريا'];

export const TRAVEL_MODES = [
  { id: 'road_half_fly', label: 'نصف الطريق ثم طيران' },
  { id: 'fly', label: 'طيران مباشر' },
  { id: 'car', label: 'بالسيارة' },
] as const;
