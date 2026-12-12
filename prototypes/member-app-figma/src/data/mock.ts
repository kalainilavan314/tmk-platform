/**
 * Sample data that mirrors the Figma frames. Replace with the /v1 API
 * (FastAPI backend, BRD §15A) — keep the same shapes.
 */
import type { L10n } from '@/i18n';

export const me = {
  name: { en: 'Kavitha Selvam', ta: 'கவிதா செல்வம்' } as L10n,
  initials: 'KS',
  memberId: 'MP-000000',
  area: { en: 'Manmunai North', ta: 'மண்முனை வடக்கு' } as L10n,
  gn: { en: 'Jaffna North [GN]', ta: 'யாழ்ப்பாணம் வடக்கு [GN]' } as L10n,
  since: { en: 'Nov 2026', ta: 'நவ 2026' } as L10n,
  validTo: { en: 'Nov 2027', ta: 'நவ 2027' } as L10n,
  mobile: '+94 77 000 0000',
  email: 'kavitha@example.com',
  nicMasked: '•••••••5678',
};

export type EventItem = {
  id: string;
  title: L10n;
  month: L10n;
  day: string;
  when: L10n;
  where: L10n;
  extra?: L10n;
  status?: 'going' | 'review' | 'reply';
  date: L10n;
  time: L10n;
  distance: string;
  access: L10n;
  organiser: L10n;
  agenda: { time: string; item: L10n }[];
  tags: L10n[];
};

export const events: EventItem[] = [
  {
    id: 'village-meeting',
    title: { en: 'Village meeting', ta: 'கிராமக் கூட்டம்' },
    month: { en: 'DEC', ta: 'டிச' },
    day: '5',
    when: { en: 'Sat 4:00 PM', ta: 'சனி மாலை 4:00' },
    where: { en: 'Community hall', ta: 'சமூக மண்டபம்' },
    extra: { en: '2.1 km · Open to all', ta: '2.1 கி.மீ · அனைவருக்கும்' },
    status: 'going',
    date: { en: 'Sat 5 Dec 2026', ta: 'சனி 5 டிசம்பர் 2026' },
    time: { en: '4:00 – 6:00 PM', ta: 'மாலை 4:00 – 6:00' },
    distance: '2.1 km',
    access: { en: 'Step-free entry · Tamil', ta: 'படியில்லா நுழைவு · தமிழ்' },
    organiser: { en: '[Area committee]', ta: '[பகுதிக் குழு]' },
    agenda: [
      { time: '4:00', item: { en: 'Welcome', ta: 'வரவேற்பு' } },
      { time: '4:15', item: { en: 'Local issues', ta: 'உள்ளூர்ப் பிரச்சினைகள்' } },
    ],
    tags: [
      { en: 'Open to all', ta: 'அனைவருக்கும்' },
      { en: 'Meeting', ta: 'கூட்டம்' },
    ],
  },
  {
    id: 'sports-day',
    title: { en: 'Sports day', ta: 'விளையாட்டு நாள்' },
    month: { en: 'DEC', ta: 'டிச' },
    day: '6',
    when: { en: 'Sun 8:00 AM', ta: 'ஞாயிறு காலை 8:00' },
    where: { en: 'School grounds', ta: 'பாடசாலை மைதானம்' },
    status: 'review',
    date: { en: 'Sun 6 Dec 2026', ta: 'ஞாயிறு 6 டிசம்பர் 2026' },
    time: { en: '8:00 AM – 1:00 PM', ta: 'காலை 8:00 – மதியம் 1:00' },
    distance: '3.4 km',
    access: { en: 'Shade and water provided', ta: 'நிழலும் குடிநீரும் உண்டு' },
    organiser: { en: '[Youth wing]', ta: '[இளைஞர் அணி]' },
    agenda: [
      { time: '8:00', item: { en: 'Opening', ta: 'தொடக்கம்' } },
      { time: '9:00', item: { en: 'Races', ta: 'ஓட்டப் போட்டிகள்' } },
    ],
    tags: [
      { en: 'Members', ta: 'உறுப்பினர்கள்' },
      { en: 'Sports', ta: 'விளையாட்டு' },
    ],
  },
  {
    id: 'youth-workshop',
    title: { en: 'Youth skills workshop', ta: 'இளைஞர் திறன் பயிற்சிப் பட்டறை' },
    month: { en: 'DEC', ta: 'டிச' },
    day: '12',
    when: { en: 'Sat 9:30 AM', ta: 'சனி காலை 9:30' },
    where: { en: 'Library hall', ta: 'நூலக மண்டபம்' },
    extra: { en: 'Members · 12 places left', ta: 'உறுப்பினர்கள் · 12 இடங்கள் உள்ளன' },
    status: 'reply',
    date: { en: 'Sat 12 Dec 2026', ta: 'சனி 12 டிசம்பர் 2026' },
    time: { en: '9:30 AM – 12:30 PM', ta: 'காலை 9:30 – மதியம் 12:30' },
    distance: '1.2 km',
    access: { en: 'Ground floor · Tamil and English', ta: 'தரைத் தளம் · தமிழ், ஆங்கிலம்' },
    organiser: { en: '[Youth wing]', ta: '[இளைஞர் அணி]' },
    agenda: [
      { time: '9:30', item: { en: 'Digital skills', ta: 'டிஜிட்டல் திறன்கள்' } },
      { time: '11:00', item: { en: 'Job interviews', ta: 'வேலை நேர்முகம்' } },
    ],
    tags: [
      { en: 'Members', ta: 'உறுப்பினர்கள்' },
      { en: 'Training', ta: 'பயிற்சி' },
    ],
  },
];

export const albums = [
  { id: 'community-gathering', title: { en: 'Community gathering', ta: 'சமூக ஒன்றுகூடல்' }, sub: { en: '28 Nov · Media team', ta: '28 நவ · ஊடகக் குழு' }, count: 48, featured: true },
  { id: 'tree-planting', title: { en: 'Tree planting day', ta: 'மரம் நடும் நாள்' }, sub: null, count: 24 },
  { id: 'harvest', title: { en: 'Harvest festival', ta: 'அறுவடைத் திருநாள்' }, sub: null, count: 36 },
  { id: 'lagoon', title: { en: 'Lagoon clean-up', ta: 'களப்புச் சுத்திகரிப்பு' }, sub: null, count: 19 },
  { id: 'school-supplies', title: { en: 'School supplies drive', ta: 'பாடசாலை உபகரண வழங்கல்' }, sub: null, count: 12 },
];

export const albumDetail = {
  description: {
    en: 'Members and families planted saplings along the school boundary.',
    ta: 'உறுப்பினர்களும் குடும்பங்களும் பாடசாலை எல்லையில் மரக்கன்றுகளை நட்டனர்.',
  } as L10n,
  date: { en: '27 Nov', ta: '27 நவ' } as L10n,
  caption: { en: 'Planting along the school boundary', ta: 'பாடசாலை எல்லையில் மரம் நடுதல்' } as L10n,
  credit: { en: '27 Nov 2026 · Photo: My People media team', ta: '27 நவ 2026 · படம்: என் மக்கள் ஊடகக் குழு' } as L10n,
};

export const activity = [
  { id: 'CN-2026-000000', kind: 'contribution', sub: { en: 'LKR 1,000 · 30 Nov', ta: 'ரூ 1,000 · 30 நவ' }, status: 'pending', filter: 'payments' },
  { id: 'SV-2026-000000', kind: 'survey', sub: { en: '30 Nov', ta: '30 நவ' }, status: 'received', filter: 'reports' },
  { id: 'CI-2026-000000', kind: 'concern', sub: { en: '8 Nov', ta: '8 நவ' }, status: 'open', filter: 'reports' },
  { id: 'EP-000000', kind: 'attendance', sub: { en: '29 Nov', ta: '29 நவ' }, status: 'done', filter: 'events' },
  { id: 'VR-2026-000000', kind: 'verification', sub: { en: '26 Nov', ta: '26 நவ' }, status: 'approved', filter: 'reports' },
] as const;
