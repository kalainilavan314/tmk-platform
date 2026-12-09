import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps } from 'react';
import { ActivityIndicator, Platform, Pressable, View, type NativeSyntheticEvent } from 'react-native';

import { colors, control, iconSize, identityColors, radius, spacing } from '@my-people/design-tokens/mobile';

import { AppText } from './AppText';
import { figmaStyles, px } from '../lib/figmaScale';

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  /** Keeps the label and adds a spinner; the button stays the same width (spec §3). */
  busy?: boolean;
  busyLabel?: string;
  disabled?: boolean;
  icon?: ComponentProps<typeof Ionicons>['name'];
  /** The icon after the label, as on "Join the Community →". */
  iconAfter?: boolean;
  accessibilityHint?: string;
};

const FILL: Record<Variant, { background: string; pressed: string; text: 'inverse' | 'default' | 'primary' | 'error'; border: string }> = {
  // The one main action: TMK red with a white label; a press darkens it slightly.
  primary: { background: colors.primary, pressed: colors.primaryDark, text: 'inverse', border: colors.primary },
  secondary: { background: colors.card, pressed: colors.surfaceVariant, text: 'default', border: colors.border },
  quiet: { background: 'transparent', pressed: colors.surfaceVariant, text: 'primary', border: 'transparent' },
  danger: { background: colors.card, pressed: colors.errorBackground, text: 'error', border: colors.errorBorder },
};

const ICON_COLOR = { inverse: colors.onPrimary, default: colors.text, primary: colors.primary, error: colors.error } as const;

/** True when focus came from the keyboard (web `:focus-visible`); any focus counts on a phone. */
function isFocusVisible(event: NativeSyntheticEvent<unknown>): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (selector: string) => boolean } } | undefined)?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

/**
 * A full-width button, 50 px tall with 12 px corners and an 18 px bold label (Figma): primary (TMK red, one per screen),
 * secondary (white with a fine border), quiet (red text) and danger (red, labelled). It shows
 * pressed, keyboard-focus, disabled and busy states; busy keeps the label, so the width never jumps.
 */
export function Button({ label, onPress, variant = 'primary', busy = false, busyLabel, disabled = false, icon, iconAfter = false, accessibilityHint }: Props) {
  const fill = FILL[variant];
  const inactive = disabled || busy;
  // Figma's unavailable main button (A05, A11): a warm grey fill with a grey label, not a faded red.
  const greyed = disabled && !busy && variant === 'primary';
  const iconColor = greyed ? identityColors.disabledText : ICON_COLOR[fill.text];
  const accessibleName = busy && busyLabel ? busyLabel : label;
  const [focused, setFocused] = useState(false);
  const glyph = busy ? <ActivityIndicator size="small" color={iconColor} /> : icon ? <Ionicons name={icon} size={px(iconSize.row)} color={iconColor} /> : null;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibleName}
      accessibilityState={{ disabled: inactive, busy }}
      aria-disabled={inactive}
      aria-busy={busy}
      accessibilityHint={accessibilityHint}
      hitSlop={{ top: 2, bottom: 2, left: 4, right: 4 }}
      onFocus={(event) => setFocused(isFocusVisible(event))}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? fill.pressed : fill.background, borderColor: fill.border },
        greyed && styles.greyed,
        focused && styles.focused,
        disabled && !greyed && styles.disabled,
      ]}>
      <View accessible={false} style={styles.inner}>
        {iconAfter ? null : glyph}
        <AppText step="card" tone={fill.text} weight={700} style={[styles.label, greyed && styles.greyedLabel]}>
          {accessibleName}
        </AppText>
        {iconAfter ? glyph : null}
      </View>
    </Pressable>
  );
}

const styles = figmaStyles({
  button: {
    minHeight: control.height,
    // At least 48 × 48 (the owner's brief), more than the 44 px minimum elsewhere.
    minWidth: control.height,
    borderRadius: radius.control,
    borderWidth: 1,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[2],
    justifyContent: 'center',
    alignItems: 'center',
    // A short colour fade on press (web); a colour change is not motion, so reduce motion needs no exception.
    ...(Platform.OS === 'web' ? ({ transitionProperty: 'background-color', transitionDuration: '150ms' } as object) : null),
  },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[3] },
  // Figma's buttons: 18 px bold labels.
  label: { textAlign: 'center', flexShrink: 1, fontSize: 18, lineHeight: 24 },
  disabled: { opacity: 0.45 },
  greyed: { backgroundColor: identityColors.disabledFill, borderColor: identityColors.disabledFill },
  greyedLabel: { color: identityColors.disabledText },
  focused: { outlineColor: colors.focusRing, outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 2 },
});
