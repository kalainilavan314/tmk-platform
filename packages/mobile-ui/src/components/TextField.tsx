import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { colors, control, radius, spacing } from '@my-people/design-tokens/mobile';
import { useTextScale } from '../display/DisplayPreferences';
import { scaledTextStyle } from '../fonts';

import { useLanguage } from '../hooks/useLanguage';
import { stringsFor } from '../strings';

import { AppText } from './AppText';
import { figmaStyles, px } from '../lib/figmaScale';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  hint?: string;
  error?: string | null;
  /** A password field, with a show/hide control. */
  secret?: boolean;
  optional?: boolean;
  /** A green line with a tick under the box when the value passes the local check (Figma A03). */
  success?: string | null;
  /** Something drawn at the right end of the box, such as a calendar icon or a badge (A13). */
  trailing?: ReactNode;
};

/** A labelled input; the error sits under it and is announced (spec §9). */
export function TextField({ label, hint, error, success, trailing, secret = false, optional = false, multiline, ...input }: Props) {
  const language = useLanguage();
  const body = scaledTextStyle(language, 'body', useTextScale());
  const text = stringsFor(language);
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const isInvalid = Boolean(error);
  const isDisabled = input.editable === false;

  return (
    <View style={styles.field}>
      <AppText step="label" tone="secondary">
        {label}
        {optional ? <AppText step="secondary" tone="muted">{`  ${text.optional}`}</AppText> : null}
      </AppText>
      <View
        style={[
          styles.box,
          multiline && styles.multiline,
          focused && styles.focused,
          isInvalid ? styles.invalid : null,
        ]}>
        <TextInput
          {...input}
          multiline={multiline}
          accessible
          accessibilityLabel={label}
          accessibilityHint={hint}
          accessibilityState={{ disabled: isDisabled }}
          aria-disabled={isDisabled}
          aria-invalid={isInvalid}
          aria-required={!optional}
          secureTextEntry={secret && hidden}
          onFocus={(event) => {
            setFocused(true);
            input.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            input.onBlur?.(event);
          }}
          placeholderTextColor={colors.textMuted}
          // In a phone's browser, 16 px or more, so it does not zoom into the field. The apps have no
          // such zoom, so there the size follows the screen like the rest of the design.
          style={[body, styles.input, Platform.OS === 'web' ? { fontSize: Math.max(16, body.fontSize) } : null]}
        />
        {secret ? (
          <Pressable
            onPress={() => setHidden((value) => !value)}
            accessible
            accessibilityRole="button"
            accessibilityLabel={hidden ? text.showPassword : text.hidePassword}
            accessibilityState={{ checked: !hidden }}
            aria-label={hidden ? text.showPassword : text.hidePassword}
            hitSlop={8}
            style={styles.reveal}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={px(22)} color={colors.text} />
          </Pressable>
        ) : null}
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      </View>
      {success && !error ? (
        <View style={styles.success} accessibilityLiveRegion="polite">
          <Ionicons name="checkmark" size={px(14)} color={colors.successText} accessibilityElementsHidden importantForAccessibility="no" />
          <AppText step="secondary" style={styles.successText}>
            {success}
          </AppText>
        </View>
      ) : null}
      {/* Figma puts the hint under the box (A02, A03). */}
      {hint ? (
        <AppText step="secondary" tone="muted">
          {hint}
        </AppText>
      ) : null}
      {error ? (
        <AppText step="secondary" tone="error" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  field: { gap: 8 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: control.input,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radius.input,
    backgroundColor: colors.card,
  },
  multiline: { minHeight: 112, alignItems: 'flex-start' },
  // Figma's focused field: a red line with a soft pink glow (A03 password). On Android only the
  // line changes: turning elevation on as a field took focus rebuilt the native input, so Android
  // moved focus to the next field, which did the same, and no letter could be typed (10 Dec video).
  focused: Platform.OS === 'android'
    ? { borderColor: colors.focusRing }
    : {
        borderColor: colors.focusRing,
        shadowColor: '#FAACAF',
        shadowOffset: { width: 2, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 6,
      },
  invalid: { borderColor: colors.error },
  input: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: spacing[2],
    color: colors.text,
    // The box around the input already shows focus (focusRing, 2 px). Without this the web build
    // also draws the browser's own focus ring inside it: two borders. Chrome draws its 'auto' ring
    // at any outline width, so the style itself must be none; React Native's types only list the
    // native styles, hence the cast, which applies to the web build alone.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  trailing: { paddingRight: 10, alignItems: 'center', justifyContent: 'center' },
  success: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  successText: { color: colors.successText },
  reveal: { width: control.input, height: control.input, alignItems: 'center', justifyContent: 'center' },
});
