/**
 * My People design tokens — taken 1:1 from the Figma exports
 * (Member · Events/Card, Gallery/Profile, New modules M01–M52).
 * Design frame: 440 × 956 pt (iPhone Pro Max). All sizes are in pt/dp.
 * Do not change values here without a matching Figma change.
 */

export const colors = {
  // Brand
  primary: '#B80F16', // buttons, active tab, headers
  primaryDark: '#930B12', // text on pink, pressed state
  primaryDeep: '#3F070B', // secure-code screen, dark notice
  cameraBg: '#150E10', // camera / photo viewer background
  cameraButton: '#33262A',

  gold: '#F7BC00', // card frame, focus rings, refresh button
  goldLight: '#FFD452', // zig-zag pattern, card border
  amberBg: '#FFECB0', // "In review", warnings
  amberText: '#7A5500',
  amberSoft: '#FEF6DE',

  green: '#38661C', // verified / going
  greenBg: '#EFF6E4',
  greenSoft: '#F1FEE9',

  blue: '#155A87',
  blueDark: '#11466A',
  blueBg: '#EBF5FD',

  pink: '#FEE8E8', // image placeholders
  pinkStrong: '#FEDADA',
  pinkSoft: '#FFF0EF',
  pinkChip: '#FEE9E8',
  pinkIcon: '#FEEEEC',

  // Neutrals
  text: '#212121',
  textBlack: '#000000',
  textStrong: '#55474A',
  muted: '#716467',
  placeholder: '#B6ACAF',
  border: '#D6CCC9',
  canvas: '#F8F5F3', // screen background under the header
  segment: '#EEE7E4', // segmented-control track
  note: '#F0EAE8', // info notes
  white: '#FFFFFF',
  scrim: 'rgba(0,0,0,0.5)',
} as const;

export const radius = {
  button: 12,
  card: 14.5,
  chip: 14.5,
  iconButton: 15,
  tile: 10,
  segment: 10,
  segmentThumb: 5,
  pill: 10,
  input: 9.5,
  sheet: 45,
  pass: 24.5,
} as const;

export const space = {
  screenX: 30, // left/right screen margin (Figma x = 28–30)
  cardPad: 14,
  gap: 16,
  rowGap: 12,
} as const;

export const size = {
  iconButton: { w: 45, h: 41 },
  rowIcon: { w: 39, h: 38 },
  button: 50,
  chip: 42,
  segment: 50,
  toggle: { w: 40, h: 20 },
  tabBar: 66,
  cardFab: 62,
} as const;

/** Type scale used across all frames. weight → font file below. */
export const type = {
  display: { fontSize: 26, weight: 'bold' }, // "Will you attend?", "Card not available"
  title: { fontSize: 22, weight: 'bold' }, // screen titles
  section: { fontSize: 18, weight: 'bold' }, // button labels, section heads
  bodyBold: { fontSize: 15, weight: 'bold' },
  bodySemi: { fontSize: 15, weight: 'semibold' },
  body: { fontSize: 15, weight: 'medium' },
  smallBold: { fontSize: 13, weight: 'bold' },
  smallSemi: { fontSize: 13, weight: 'semibold' },
  smallMedium: { fontSize: 13, weight: 'medium' },
  small: { fontSize: 13, weight: 'regular' },
  micro: { fontSize: 10, weight: 'bold' },
} as const;

export type TypeVariant = keyof typeof type;
export type Weight = 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';

/** Anek Latin for English, Anek Tamil for Tamil (both used in the Figma file). */
export const fontFamily: Record<'latin' | 'tamil', Record<Weight, string>> = {
  latin: {
    regular: 'AnekLatin_400Regular',
    medium: 'AnekLatin_500Medium',
    semibold: 'AnekLatin_600SemiBold',
    bold: 'AnekLatin_700Bold',
    extrabold: 'AnekLatin_800ExtraBold',
  },
  tamil: {
    regular: 'AnekTamil_400Regular',
    medium: 'AnekTamil_500Medium',
    semibold: 'AnekTamil_600SemiBold',
    bold: 'AnekTamil_700Bold',
    extrabold: 'AnekTamil_800ExtraBold',
  },
};

/** Tamil glyphs need more vertical room (BRD: line height 1.55–1.65×). */
export const lineHeight = (fontSize: number, tamil: boolean) =>
  Math.round(fontSize * (tamil ? 1.55 : 1.3));

/** Minimum touch target (BRD NFR / WCAG 2.5.8). */
export const HIT = 44;
