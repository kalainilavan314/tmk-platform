// The fonts of the native apps (CLAUDE.md): Anek Latin for English and UI text and Anek Tamil for
// Tamil, as in the owner's Figma design (the owner explicitly approved this font change on
// 5 December 2026, replacing Outfit and Noto Sans Tamil); JetBrains Mono for IDs and references.
// Each app's root layout passes `appFonts` to expo-font's useFonts() before showing any text.
// One import per weight, so a build carries only the weights the apps load, not the whole family.
import { AnekLatin_300Light } from '@expo-google-fonts/anek-latin/300Light';
import { AnekLatin_400Regular } from '@expo-google-fonts/anek-latin/400Regular';
import { AnekLatin_500Medium } from '@expo-google-fonts/anek-latin/500Medium';
import { AnekLatin_600SemiBold } from '@expo-google-fonts/anek-latin/600SemiBold';
import { AnekLatin_700Bold } from '@expo-google-fonts/anek-latin/700Bold';
import { AnekLatin_800ExtraBold } from '@expo-google-fonts/anek-latin/800ExtraBold';
import { AnekTamil_400Regular } from '@expo-google-fonts/anek-tamil/400Regular';
import { AnekTamil_500Medium } from '@expo-google-fonts/anek-tamil/500Medium';
import { AnekTamil_600SemiBold } from '@expo-google-fonts/anek-tamil/600SemiBold';
import { AnekTamil_700Bold } from '@expo-google-fonts/anek-tamil/700Bold';
import { AnekTamil_800ExtraBold } from '@expo-google-fonts/anek-tamil/800ExtraBold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { comfortableTypeScale, lineHeightRatio, typeScale, type FontWeight } from '@my-people/design-tokens/mobile';

import { textPx } from './lib/figmaScale';

export const appFonts = {
  AnekLatin_300Light,
  AnekLatin_400Regular,
  AnekLatin_500Medium,
  AnekLatin_600SemiBold,
  AnekLatin_700Bold,
  AnekLatin_800ExtraBold,
  AnekTamil_400Regular,
  AnekTamil_500Medium,
  AnekTamil_600SemiBold,
  AnekTamil_700Bold,
  AnekTamil_800ExtraBold,
  JetBrainsMono_400Regular,
};

/** The default scale, or the roomier one member-facing native screens opt into (AppTypographyProvider). */
export type TypographyScale = 'default' | 'comfortable';

/** The loaded monospace font, for member IDs and reference numbers. */
export const monoFontFamily = 'JetBrainsMono_400Regular';

const LATIN: Record<FontWeight, string> = {
  300: 'AnekLatin_300Light',
  400: 'AnekLatin_400Regular',
  500: 'AnekLatin_500Medium',
  600: 'AnekLatin_600SemiBold',
  700: 'AnekLatin_700Bold',
  800: 'AnekLatin_800ExtraBold',
};

// Anek Tamil is loaded from Regular up; Light reads as Regular.
const TAMIL: Record<FontWeight, string> = {
  300: 'AnekTamil_400Regular',
  400: 'AnekTamil_400Regular',
  500: 'AnekTamil_500Medium',
  600: 'AnekTamil_600SemiBold',
  700: 'AnekTamil_700Bold',
  800: 'AnekTamil_800ExtraBold',
};

/**
 * Anek Tamil is drawn to match Anek Latin, so Tamil text keeps the same size as the English step,
 * as the Figma design does (the 10 % reduction was only for Noto Sans Tamil).
 */
export const TAMIL_SIZE_RATIO = 1;

export function tamilSize(latinSize: number): number {
  if (latinSize <= 12) return latinSize;
  return Math.max(12, Math.round(latinSize * TAMIL_SIZE_RATIO));
}

/** The loaded font for a language and weight. Native apps cannot fall back per glyph, so Tamil gets its own font. */
export function fontFamilyFor(language: string, weight: FontWeight): string {
  return language === 'ta' ? TAMIL[weight] : LATIN[weight];
}

/** textStyle with the size and line height multiplied by the member's in-app text size (M44). */
export function scaledTextStyle(
  language: string,
  step: keyof typeof typeScale,
  scale: number,
  typography: TypographyScale = 'default',
) {
  const base = textStyle(language, step, typography);
  return { ...base, fontSize: Math.round(base.fontSize * scale), lineHeight: Math.ceil(base.lineHeight * scale) };
}

/** Font, size and line height for a step of the type scale. */
export function textStyle(language: string, step: keyof typeof typeScale, typography: TypographyScale = 'default') {
  const steps = typography === 'comfortable' ? comfortableTypeScale : typeScale;
  const { size: latinSize, lineHeight, weight } = steps[step];
  const tamil = language === 'ta';
  // Tamil is set a step smaller than English (tamilSize) and gets more line height
  // (lineHeightRatio.tamil) for the vowel signs above and below the letters.
  const size = tamil ? tamilSize(latinSize) : latinSize;
  // Text must remain readable when system font scaling expands Tamil glyphs: every step keeps
  // above a 1.45 line-height baseline, and Tamil gets its larger script-specific leading.
  const accessibleLineHeight = Math.ceil(size * 1.45);
  const tamilLineHeight = Math.ceil(size * lineHeightRatio.tamil);
  const figmaLineHeight = tamil
    ? Math.max(Math.ceil(lineHeight * TAMIL_SIZE_RATIO), accessibleLineHeight, tamilLineHeight)
    : Math.max(lineHeight, accessibleLineHeight);
  // The type scale is in Figma's 440 px frame; textPx fits it to this screen (figmaScale.ts).
  return { fontFamily: fontFamilyFor(language, weight), ...textPx(size, figmaLineHeight) };
}
