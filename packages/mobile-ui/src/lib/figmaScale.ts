import { Dimensions, PixelRatio, StyleSheet } from 'react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';

/**
 * The owner's Figma screens are drawn on a 440 px wide frame. Phones are narrower (most Android
 * phones are 360-412 dp, iPhones 375-430 pt), so the Figma numbers used as they are made every
 * screen about a fifth too big on a 360 dp phone and pushed buttons below the fold. Every Figma
 * size therefore goes through `px()` (or a `figmaStyles` sheet), which shrinks it in proportion to
 * the screen (its width, or on short phones its height). Wider screens (tablets, the web on a computer) keep the Figma size: the
 * design is never blown up.
 *
 * The factor is read once, when the app starts: the app is portrait-only, so the width does not
 * change while it runs.
 */
export const FIGMA_FRAME_WIDTH = 440;

/** Below this the design would become too small to read; 320 dp phones get this factor. */
const SMALLEST_FACTOR = 0.72;

/** Tap targets keep at least 44 pt (Apple) / close to Android's 48 dp, whatever the screen. */
const MIN_TARGET = 44;

/**
 * Text keeps at least 10 pt so the smallest Figma captions stay readable on small phones. Any higher
 * and Figma's 12 px labels grow faster than their boxes on a 360 dp phone and wrap where Figma has one line.
 */
const MIN_TEXT = 10;

/**
 * The Figma frame is 956 px tall, of which about 900 is the app's own content (the rest is the
 * status bar and home bar). Short phones (iPhone SE 375 × 667, 16:9 Androids 360 × 640) are
 * relatively shorter than the frame, so there the height decides: the welcome and sign-in screens
 * then still fit without scrolling, as they do in Figma. Tall phones are always limited by width.
 */
const FIGMA_CONTENT_HEIGHT = 900;

/** Wider than this is a tablet or a computer's browser: no phone shape to fit. */
const PHONE_MAX_WIDTH = 600;

/**
 * The height the app's own content has. Android draws edge to edge (Expo SDK 58), so its window
 * height includes the status and navigation bars; on a 360 × 800 phone that made the design about
 * 70 dp too tall and the welcome screen scrolled (10 Dec video).
 */
function contentHeight(height: number): number {
  const insets = initialWindowMetrics?.insets;
  return insets ? height - insets.top - insets.bottom : height;
}

function readFactor(): number {
  const { width } = Dimensions.get('window');
  const height = contentHeight(Dimensions.get('window').height);
  if (!width) return 1;
  const byWidth = width / FIGMA_FRAME_WIDTH;
  const byHeight = width < PHONE_MAX_WIDTH && height > 0 ? height / FIGMA_CONTENT_HEIGHT : byWidth;
  return Math.min(1, Math.max(SMALLEST_FACTOR, Math.min(byWidth, byHeight)));
}

/**
 * How much this screen shrinks the Figma frame: 1 at 440 dp and wider, about 0.82 on a 360 × 800
 * phone, about 0.74 on an iPhone SE.
 */
export const figmaFactor = readFactor();

/** A Figma size (spacing, size, radius, icon) for this screen, rounded to a whole device pixel. */
export function px(value: number): number {
  return PixelRatio.roundToNearestPixel(value * figmaFactor);
}

/** A Figma font size for this screen; never below 10 unless Figma itself drew it smaller. */
export function fontPx(size: number): number {
  return Math.max(Math.min(size, MIN_TEXT), px(size));
}

/** A Figma font size and its line height, the line height kept in Figma's ratio to the size. */
export function textPx(size: number, lineHeight: number): { fontSize: number; lineHeight: number } {
  const fontSize = fontPx(size);
  return { fontSize, lineHeight: Math.ceil(lineHeight * (fontSize / size)) };
}

// Lengths that scale with the screen. Border widths, flex, opacity, z-order and elevation keep
// their value: a 1 px line stays 1 px.
const LENGTH_KEYS = new Set([
  'width', 'height', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight',
  'padding', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'paddingHorizontal',
  'paddingVertical', 'paddingStart', 'paddingEnd', 'paddingBlock', 'paddingInline',
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal',
  'marginVertical', 'marginStart', 'marginEnd', 'marginBlock', 'marginInline',
  'gap', 'rowGap', 'columnGap', 'top', 'bottom', 'left', 'right', 'start', 'end', 'inset',
  'borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius',
  'borderBottomRightRadius', 'borderTopStartRadius', 'borderTopEndRadius',
  'borderBottomStartRadius', 'borderBottomEndRadius', 'shadowRadius', 'letterSpacing',
]);

// A box this size or bigger in Figma is a button or a tap area: it never drops below MIN_TARGET.
const TARGET_KEYS = new Set(['width', 'height', 'minWidth', 'minHeight']);

type Style = Record<string, unknown>;

function scaleStyle(style: Style): Style {
  const out: Style = { ...style };
  for (const [key, value] of Object.entries(style)) {
    if (typeof value !== 'number') continue;
    if (key === 'fontSize') {
      out.fontSize = fontPx(value);
    } else if (key === 'lineHeight') {
      const size = typeof style.fontSize === 'number' ? style.fontSize : null;
      out.lineHeight = size ? Math.ceil(value * (fontPx(size) / size)) : px(value);
    } else if (LENGTH_KEYS.has(key)) {
      const scaled = px(value);
      out[key] = TARGET_KEYS.has(key) && value >= MIN_TARGET ? Math.max(MIN_TARGET, scaled) : scaled;
    }
  }
  if (style.shadowOffset && typeof style.shadowOffset === 'object') {
    const { width = 0, height = 0 } = style.shadowOffset as { width?: number; height?: number };
    out.shadowOffset = { width: px(width), height: px(height) };
  }
  // A Figma circle or pill stays one: when the radius was half the box, it is half the new box,
  // even where a tap-target floor made the box bigger than the plain factor.
  if (typeof style.borderRadius === 'number') {
    const sides = [style.width, style.height].filter((side): side is number => typeof side === 'number');
    if (sides.length > 0 && style.borderRadius * 2 >= Math.min(...sides)) {
      const newSides = [out.width, out.height].filter((side): side is number => typeof side === 'number');
      out.borderRadius = Math.min(...newSides) / 2;
    }
  }
  return out;
}

/**
 * StyleSheet.create for Figma screens: every length, font size and radius is scaled to this
 * screen (see px). Use it wherever the numbers come from the Figma design.
 */
export const figmaStyles: typeof StyleSheet.create = (styles) => {
  const scaled: Record<string, Style> = {};
  for (const [name, style] of Object.entries(styles as Record<string, Style>)) {
    scaled[name] = style && typeof style === 'object' ? scaleStyle(style) : style;
  }
  return StyleSheet.create(scaled as typeof styles);
};
