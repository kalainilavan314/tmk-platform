import { StyleSheet } from 'react-native';

import { colors } from '@my-people/design-tokens/mobile';

/**
 * The look of the party fund screens: the payment design the owner chose on 18 November 2026
 * (rounded boxes, pill buttons, a dark account card) in the app's dark glass theme of 29 November:
 * charcoal boxes on the near-black page, light text, and cyan for the main action and the choice.
 */
export const fundColors = {
  page: colors.page,
  box: colors.card,
  raised: colors.surfaceVariant,
  /** Text and outline icons. */
  ink: colors.text,
  inkSoft: colors.textSecondary,
  muted: colors.textMuted,
  line: colors.border,
  /** Light text on the dark account card. */
  onInk: colors.onPhoto,
  /** The main action and the chosen option: cyan with a dark label. */
  action: colors.primary,
  actionPressed: colors.primaryMid,
  onAction: colors.onPrimary,
} as const;

export const fundStyles = StyleSheet.create({
  box: {
    backgroundColor: fundColors.box,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
});
