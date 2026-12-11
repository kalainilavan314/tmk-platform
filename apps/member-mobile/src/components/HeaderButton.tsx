import { Pressable } from 'react-native';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

/** The small white word button at the right of a white header: M12's "Quick exit", M16's "Save draft". */
export function HeaderButton({ label, onPress, hint }: { label: string; onPress: () => void; hint?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Label size={13} weight={700}>
        {label}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  button: {
    height: 41,
    paddingHorizontal: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
});
