// Design tokens for the Expo app, members and the Staff section (import '@my-people/design-tokens/mobile').
//
// On 29 November 2026 the owner chose a dark glass theme for the whole app (it replaces the sage
// design of 18 November): a near-black page, charcoal cards, frosted charcoal for the header, tab bar
// and photo captions, and ice cyan for the main action and the current selection. The PWA and the
// dashboard keep the root entry's colours, and so do the party's official marks (the TMK logo, flag
// and the membership card artwork). Spacing, control heights and type sizes still come from the root.
//
// Fonts are locked (CLAUDE.md): on 11 November 2026 the owner asked for Outfit for English and UI
// text in the Expo app, so it differs from the root entry's Inter. Tamil stays Noto Sans Tamil, which
// Outfit has no glyphs for, and IDs stay JetBrains Mono. Colours used for text pass WCAG AA on the
// surfaces they sit on (test/mobile.test.ts).
import * as brand from '@my-people/design-tokens';

/**
 * The dark glass theme (owner's brief, 29 November 2026): a near-black page, solid charcoal cards and
 * inputs, frosted charcoal for the layers things scroll behind (header, tab bar, photo captions), and
 * ice cyan for the one main action and the current selection. Text and icons stay fully opaque.
 */
const glass = {
  page: '#080D11',
  surface: '#151D23',
  raised: '#202B32',
  frosted: 'rgba(21, 29, 35, 0.88)',
  edge: 'rgba(209, 239, 247, 0.16)',
  text: '#F4F8FA',
  textSecondary: '#B8C7CE',
  cyan: '#78DFF2',
  onCyan: '#08232B',
  selected: '#17343D',
} as const;

export const colors = {
  ...brand.colors,
  // Ice cyan carries the main action, links, switches and the chosen tab; its dark label reads at 11:1.
  primary: glass.cyan,
  primaryDark: glass.selected,
  primaryMid: '#5FCBE0',
  primaryLight: '#A9ECF7',
  primaryContainer: glass.selected,
  onPrimary: glass.onCyan,
  /** Light text and icons over photographs and the dark brand artwork (card, hero, captions). */
  onPhoto: glass.text,
  // The chosen state of chips, toggles and answer scales: a deep cyan-tinted fill with a cyan edge.
  brandYellow: glass.selected,
  brandGold: glass.cyan,
  onBrandAccent: glass.text,
  page: glass.page,
  card: glass.surface,
  surfaceVariant: glass.raised,
  text: glass.text,
  textSecondary: glass.textSecondary,
  textMuted: '#9DAEB6',
  border: glass.edge,
  inputBorder: 'rgba(209, 239, 247, 0.30)',
  divider: 'rgba(209, 239, 247, 0.10)',
  controlBorder: '#8FA3AC',
  focusRing: glass.cyan,
  link: glass.cyan,
  switchOn: glass.cyan,
  // Status on dark surfaces: light coloured text on a deep tint of the same colour.
  success: '#70D6A2',
  successText: '#70D6A2',
  successBackground: '#163027',
  warning: '#F4C655',
  warningText: '#F4C655',
  warningBackground: '#2C2818',
  warningBorder: '#5A4A1E',
  warningPill: '#3A3320',
  error: '#FF9296',
  errorBackground: '#35191C',
  errorBorder: '#6B2F36',
  /** Frosted charcoal for layers content moves behind: the header, the tab bar and photo captions. */
  glass: glass.frosted,
  glassBorder: glass.edge,
  /** Shadow colour for the few raised surfaces. */
  shadow: '#000000',
  /** The Staff workspace card's sparkle (owner's request, 26 November 2026). */
  highlightGold: '#f2c94c',
} as const;

/** Home's Quick actions on the dark glass theme: a dark fade along a photo's lower edge under a frosted caption. */
export const photoCaption = {
  fade: ['rgba(8, 13, 17, 0)', 'rgba(8, 13, 17, 0.72)'],
  bar: 'rgba(15, 21, 26, 0.86)',
} as const;

/** The Staff workspace card's moving neon edge and glow, in order round the gradient (owner's reference video). */
export const staffGlow = ['#ec4899', '#8b5cf6', '#3b82f6', '#22d3ee', '#a8e6c9', '#f2c94c', '#ec4899'] as const;

/**
 * The tile behind an icon (quick actions, list rows, notices): one deep cyan-tinted tile with a cyan
 * icon for every function; only rose (sign-out, danger) and amber (warnings) keep a meaning of their own.
 */
const glassTile = { background: glass.selected, icon: glass.cyan } as const;
export const tints = {
  blue: glassTile,
  green: glassTile,
  sand: glassTile,
  teal: glassTile,
  purple: glassTile,
  rose: { background: '#35191C', icon: '#FF9296' },
  amber: { background: '#2C2818', icon: '#F4C655' },
  brand: glassTile,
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
export const radius = { ...brand.radius, control: 14, card: 18, input: 14, tile: 12, sheet: 22 } as const;

/** Heights in pixels. Every touch target is at least 44 × 44; main buttons and inputs are 48. */
export const control = { ...brand.control, input: brand.control.height, tabBar: 56 } as const;

/** Font family names; the app loads them with expo-font. */
export const fontFamily = {
  ui: 'Outfit',
  tamil: 'Noto Sans Tamil',
  mono: 'JetBrains Mono',
} as const;

export type FontWeight = 300 | 400 | 500 | 600 | 700;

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
