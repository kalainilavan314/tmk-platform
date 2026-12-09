import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px } from '../lib/figmaScale';

/**
 * The header's back button as the Figma design draws it: a 45 × 41 warm grey tile with a dark
 * chevron, on every platform (the touch area is at least 48 px with its hit slop).
 */
export function WebBackButton({ label }: { label: string }) {
  return (
    <Pressable
      onPress={() => router.back()}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Ionicons name="chevron-back" size={px(22)} color={colors.text} />
    </Pressable>
  );
}

const styles = figmaStyles({
  button: {
    width: 45,
    height: 41,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 14,
    marginRight: 6,
    backgroundColor: colors.surfaceVariant,
  },
  pressed: { backgroundColor: colors.track },
});
