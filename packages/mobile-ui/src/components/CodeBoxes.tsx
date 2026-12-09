import { useRef, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '@my-people/design-tokens/mobile';

import { fontFamilyFor } from '../fonts';
import { useLanguage } from '../hooks/useLanguage';
import { figmaStyles } from '../lib/figmaScale';

type Props = {
  /** Read by screen readers as the field's name, e.g. "Confirm by SMS code". */
  label: string;
  value: string;
  onChangeText: (code: string) => void;
  length?: number;
  editable?: boolean;
};

/**
 * Figma's SMS code (A13): six white boxes, one digit each. One real input lies over the boxes, so the
 * phone's "fill from SMS" works, screen readers meet a single labelled field, and a paste fills all six.
 */
export function CodeBoxes({ label, value, onChangeText, length = 6, editable = true }: Props) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const language = useLanguage();
  const digits = value.padEnd(length, ' ').slice(0, length).split('');

  return (
    <Pressable onPress={() => input.current?.focus()} accessibilityRole="none" importantForAccessibility="no" style={styles.row}>
      {digits.map((digit, index) => (
        <View key={index} style={[styles.box, index === value.length && editable && styles.next]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={[styles.digit, { fontFamily: fontFamilyFor(language, 600) }]}>{digit.trim()}</Text>
        </View>
      ))}
      <TextInput
        ref={input}
        value={value}
        onChangeText={(text) => onChangeText(text.replace(/\D/g, '').slice(0, length))}
        editable={editable}
        accessible
        accessibilityLabel={label}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={length}
        caretHidden
        style={styles.overlay}
      />
    </Pressable>
  );
}

const styles = figmaStyles({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  box: {
    width: 44,
    height: 46,
    borderRadius: 5,
    borderWidth: 0.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  next: { borderColor: colors.primary, borderWidth: 1 },
  digit: { color: '#000000', fontSize: 16, lineHeight: 22, textAlign: 'center' },
  // Invisible but still focusable and tappable over the whole row.
  overlay: {
    ...StyleSheet.absoluteFill,
    opacity: 0.011,
    color: 'transparent',
    fontSize: 16,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
});
