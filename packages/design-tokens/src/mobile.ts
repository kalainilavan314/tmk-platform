// Design tokens for the Expo app, members and the Staff section (import '@my-people/design-tokens/mobile').
//
// Since 5 December 2026 the app follows the owner's finished Figma design ("My People — Member App
// Design System", file VUGS0OsNZvFYcuoegHejDD): TMK red #B80F16 on a warm cream page, white cards and
// inputs with a #D6CCC9 edge, and the gold zig-zag header edge. It replaces the dark glass theme of
// 29 November. The PWA and the dashboard keep the root entry's colours. Spacing, control heights and
// type sizes come from the root entry and the Figma values below.
//
// Fonts are locked (CLAUDE.md): on 5 December 2026 the owner explicitly approved the Figma design's
// fonts for the Expo app, Anek Latin for English and UI text and Anek Tamil for Tamil (replacing
// Outfit and Noto Sans Tamil); IDs stay JetBrains Mono. The dashboard and PWA keep the root fonts. Colours used for text pass WCAG AA on the
// surfaces they sit on (test/mobile.test.ts).
import * as brand from '@my-people/design-tokens';

/** The Figma design's palette, sampled from its frames (A01, A02, H01). */
const figma = {
  red: '#B80F16',
  redPressed: '#8D0A12',
  redSoft: '#FCE9EA',
  page: '#F8F5F3',
  card: '#FFFFFF',
  sunken: '#F0EAE8',
  track: '#EEE7E4',
  edge: '#D6CCC9',
  ink: '#212121',
  inkSoft: '#55474A',
  muted: '#716467',
  gold: '#E8973F',
} as const;

export const colors = {
  ...brand.colors,
  // TMK red carries the main action, links, switches and the current tab; white reads at 6.3:1 on it.
  primary: figma.red,
  primaryDark: figma.redPressed,
  primaryMid: '#C51A23',
  primaryLight: '#E4A5A8',
  primaryContainer: figma.redSoft,
  onPrimary: '#FFFFFF',
  /** Light text and icons over photographs and the red header. */
  onPhoto: '#FFFFFF',
  // The chosen state of chips and answer scales: a soft red fill with a red edge.
  brandYellow: figma.redSoft,
  brandGold: figma.red,
  onBrandAccent: figma.ink,
  page: figma.page,
  card: figma.card,
  surfaceVariant: figma.sunken,
  /** The track behind segmented choices (Figma's NIC / Passport switch). */
  track: figma.track,
  text: figma.ink,
  textSecondary: figma.inkSoft,
  textMuted: figma.muted,
  border: figma.edge,
  inputBorder: figma.edge,
  divider: figma.track,
  controlBorder: '#8A7C7F',
  focusRing: figma.red,
  link: figma.red,
  switchOn: figma.red,
  // Figma's green: "Format looks great", met password rules, "Confirmed" (A03, A13).
  success: '#38661C',
  successText: '#38661C',
  successBackground: '#EFF6E4',
  warning: '#B26A00',
  warningText: '#7A4B00',
  warningBackground: '#FEF6DE',
  warningBorder: '#F2D27A',
  warningPill: '#FFE7A3',
  error: '#B91C1C',
  errorBackground: '#FEF2F2',
  errorBorder: '#F3C9CF',
  /** The tab bar and sticky header: white over the cream page. */
  glass: 'rgba(255, 255, 255, 0.97)',
  glassBorder: figma.edge,
  shadow: '#3A1E1E',
  /** The gold of "Welcome" on the red header. */
  highlightGold: figma.gold,
  /** The zig-zag edge under red headers: gold strokes with brighter gold dots at the corners. */
  zigzagLine: '#F7BC00',
  /** M35's gold "What to do" button on the dark red warning card. */
  actionGold: '#F7BC00',
  zigzagDot: '#FFD452',
  /** The password strength bars (A03): a full gold bar, softer gold bars, then the empty track. */
  strengthStrong: '#F7BC00',
  strengthSoft: '#FFD452',
} as const;

/**
 * The identity and setup screens (A04 to A18): Figma's blue, amber and grey notice panels, the dashed photo
 * boxes, the receipt box, the dark live-selfie camera, and the gold progress of A15 and A18. Text colours
 * read at 4.5:1 or more on their panels.
 */
export const identityColors = {
  infoPanel: '#EBF5FD',
  infoText: '#155A87',
  amberPanel: '#FFECB0',
  amberText: '#7A5500',
  receiptPanel: '#FEF2CF',
  receiptEdge: '#FFD452',
  dropZone: '#FFEEED',
  dropZoneEdge: '#930B12',
  dropZoneSoftEdge: '#FFDAD7',
  failedRow: '#FEE9E7',
  acceptedTile: '#F1FEE9',
  passportTile: '#E6F0F7',
  cardEdgeStrong: '#B6ACAF',
  disabledFill: '#E6DEDB',
  disabledText: '#6B5D60',
  camera: '#150E10',
  cameraTile: '#33262A',
  cameraMuted: '#B6ACAF',
  cameraGuide: '#F7BC00',
  /** A15's answered questions and A18's finished steps; A18's empty segments sit on the red header. */
  progressGold: '#F7BC00',
  progressOnRed: 'rgba(214, 204, 201, 0.5)',
  /** A18's line under "Welcome back" on the red header. */
  heroLine: '#F1FEE9',
  /** H07's danger banner (Figma #FEE9E8). */
  dangerPanel: '#FEE9E8',
  /** H06's issue cover behind the status pill (Figma #FEE8E8). */
  issueCover: '#FEE8E8',
  /** H08's photo block when the member adds no photo (Figma #F87B7B). */
  coverCoral: '#F87B7B',
  // Figma H15's course cover and H16's lesson cover.
  courseCover: '#FEDADA',
  lessonCover: '#FBC6C6',
  /** Figma's radio ring on H08's visibility cards. */
  radioRing: '#767676',
  /** Figma's black text on the H07 category buttons and description, a shade darker than ink. */
  black: '#000000',
  /** E01 and E06's red "Reply" pill text and grey event-type pill. */
  replyText: '#930B12',
  tagGrey: '#ECE8E9',
  /** E05's section labels and chip edges; E07's grey note panel and the red choice tile. */
  sectionLabel: '#55474A',
  chipEdge: '#B6ACAF',
  notePanel: '#F0EAE8',
  choiceTileRed: '#FEEEEC',
  /** E08's dark strip on the red pass page. */
  passStrip: '#3F070B',
  /** G03's grey caption lines on the dark photo page. */
  captionGrey: '#DDDADB',
} as const;

/**
 * Home (H01, H02) and the tab bar: the red header's gold "Welcome", pale name and see-through buttons,
 * the gold-edged next-step and review cards, the shortcut tiles and the event and update tiles.
 */
export const homeColors = {
  welcome: '#FFD452',
  name: '#F1FEE9',
  heroButton: 'rgba(255, 255, 255, 0.3)',
  unreadDot: '#FFD452',
  nextPanel: '#FEF6DE',
  nextEdge: '#FFD452',
  nextTile: '#FFECB0',
  nextText: '#7A5500',
  eventCover: '#FEE8E8',
  updateTile: '#FFF0EF',
  shortcutAmber: '#FFECB0',
  shortcutGreen: '#EFF6E4',
  shortcutBlue: '#EBF5FD',
  shortcutAmberIcon: '#7A5500',
  shortcutGreenIcon: '#38661C',
  shortcutBlueIcon: '#155A87',
  tabActive: '#B80F16',
  tabInactive: '#212121',
  cardRing: '#F7BC00',
} as const;

/** A dark fade along a photo's lower edge, under a white caption (Home's Quick actions). */
export const photoCaption = {
  fade: ['rgba(33, 33, 33, 0)', 'rgba(33, 33, 33, 0.45)'],
  bar: 'rgba(255, 255, 255, 0.96)',
} as const;

/** The Staff workspace card's moving neon edge and glow, in order round the gradient (owner's reference video). */
export const staffGlow = ['#ec4899', '#8b5cf6', '#3b82f6', '#22d3ee', '#a8e6c9', '#f2c94c', '#ec4899'] as const;

/**
 * The tile behind an icon (Figma's quick tiles and list rows): soft red, sand, green and blue squares,
 * each with a darker icon of its own colour; rose (danger) and amber (warnings) keep their meaning.
 */
export const tints = {
  brand: { background: figma.redSoft, icon: figma.red },
  sand: { background: '#FFF0C2', icon: '#7A5200' },
  green: { background: '#EFF6E4', icon: '#3C6E1F' },
  blue: { background: '#E6F0F7', icon: '#1F5F8B' },
  teal: { background: '#E3F3F1', icon: '#1E6B63' },
  purple: { background: '#F0EAF8', icon: '#5B3E8C' },
  rose: { background: '#FDE8E8', icon: '#B42318' },
  amber: { background: '#FEF6DE', icon: '#8A5A00' },
} as const;

export type Tint = keyof typeof tints;

/**
 * Icon sizes in pixels, one per place, so the same function looks the same everywhere. Ionicons'
 * outline set is the app's one icon library (about a 1.8 px stroke at 24 px).
 */
export const iconSize = {
  /** Bottom tab bar. */
  tab: 24,
  /** Profile, notifications and back in the top bar. */
  header: 22,
  /** Quick-action tiles and notices (on a 48 px tile). */
  action: 24,
  /** Leading icon of a list row (on a 40 px tile) and of a card heading. */
  row: 20,
  /** A trailing chevron or a small inline icon beside text. */
  chevron: 18,
  /** Status marks inside tags and beside short labels. */
  status: 16,
  /** The one large icon of an empty, success or error state. */
  state: 40,
} as const;

/** Square tiles that hold an icon: 48 for quick actions and notices, 40 for list rows, 40 for header buttons. */
export const iconTile = { action: 48, row: 40, header: 40 } as const;

/** Spacing on the PWA's 4-point grid; the screen gutter is 16. */
export const spacing = { ...brand.spacing, 5: 20 } as const;

/** Corner radii: tags 4, icon tiles 12, inputs and buttons 14, cards 18, sheets 22 (the sage design's soft corners). */
export const radius = { ...brand.radius, control: 12, card: 15, input: 10, tile: 12, sheet: 22 } as const;

/** Heights in pixels. Every touch target is at least 44 × 44; main buttons and inputs are 48. */
export const control = { ...brand.control, height: 50, input: 50, tabBar: 56 } as const;

/** Font family names; the app loads them with expo-font. */
export const fontFamily = {
  ui: 'Anek Latin',
  tamil: 'Anek Tamil',
  mono: 'JetBrains Mono',
} as const;

export type FontWeight = 300 | 400 | 500 | 600 | 700 | 800;

/**
 * Type scale: the PWA's sizes (root entry), plus "display" (a person's name on Home) and "title"
 * at the page and section sizes. Size and line height in pixels; never negative letter spacing.
 */
export const typeScale = {
  display: { size: 22, lineHeight: 30, weight: 700 },
  page: { size: 22, lineHeight: 30, weight: 700 },
  title: { size: 16, lineHeight: 24, weight: 700 },
  section: { size: 16, lineHeight: 24, weight: 700 },
  card: { size: 13, lineHeight: 20, weight: 600 },
  body: { size: 15, lineHeight: 22, weight: 400 },
  label: { size: 13, lineHeight: 18, weight: 600 },
  secondary: { size: 13, lineHeight: 20, weight: 400 },
  caption: { size: 11, lineHeight: 17, weight: 600 },
  nav: { size: 10, lineHeight: 15, weight: 600 },
} as const satisfies Record<string, { size: number; lineHeight: number; weight: FontWeight }>;

/**
 * The roomier scale for member-facing native screens (Puvi, 13 November 2026), on the same steps;
 * fonts stay locked. Apps opt in with AppTypographyProvider; the default scale stays the PWA's.
 */
export const comfortableTypeScale = {
  display: brand.comfortableTypeScale.page,
  page: brand.comfortableTypeScale.page,
  title: brand.comfortableTypeScale.section,
  section: brand.comfortableTypeScale.section,
  card: brand.comfortableTypeScale.card,
  body: brand.comfortableTypeScale.body,
  label: brand.comfortableTypeScale.label,
  secondary: brand.comfortableTypeScale.secondary,
  caption: brand.comfortableTypeScale.caption,
  nav: brand.comfortableTypeScale.nav,
} as const satisfies Record<keyof typeof typeScale, { size: number; lineHeight: number; weight: FontWeight }>;

/** Tamil script needs more line height than Latin text. */
export const lineHeightRatio = brand.lineHeightRatio;

export const motion = brand.motion;
