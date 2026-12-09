import { createElement } from 'react';
import { colors } from '@my-people/design-tokens/mobile';

import { WebBackButton } from '../components/WebBackButton';
import { fontFamilyFor, tamilSize, type TypographyScale } from '../fonts';
import { fontPx, px } from './figmaScale';

/**
 * Header styling for the stacks, as in the Figma design: a white bar, the title 22 px bold on the left
 * beside a 45 × 41 back tile (BackButton) on every platform.
 */
export function headerOptions(language: string, _scale: TypographyScale = 'default') {
    return {
    headerStyle: { backgroundColor: colors.card },
    headerShadowVisible: false,
    headerTintColor: colors.text,
    headerTitleAlign: 'left' as const,
    // A long title (common in Tamil) is cut with an ellipsis; this keeps a gap between it and the back arrow.
    headerTitleContainerStyle: { paddingHorizontal: px(8) },
    headerTitleStyle: {
      fontFamily: fontFamilyFor(language, 700),
      fontSize: fontPx(language === 'ta' ? tamilSize(22) : 22),
      color: colors.text,
    },
    headerBackButtonDisplayMode: 'minimal' as const,
    // Without a back title the button is announced with the previous route's
    // name, e.g. "(tabs), back". "Back" makes it "Go back".
    headerBackTitle: language === 'ta' ? 'பின்செல்' : 'Back',
    // Figma's back tile on every platform (the native arrow cannot take its shape).
    headerLeft: ({ canGoBack }: { canGoBack?: boolean }) =>
      canGoBack ? createElement(WebBackButton, { label: language === 'ta' ? 'பின்செல்' : 'Back' }) : null,
    contentStyle: { backgroundColor: colors.page },
  };
}
