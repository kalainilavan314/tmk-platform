import { Pressable } from 'react-native';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

/**
 * Figma's 42 px filter chip (G01, P04, M15): white with a grey edge, red with white words when chosen.
 * Put a row of them in a view with role radiogroup.
 */
export function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      aria-checked={selected}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}>
      <Label size={15} weight={600} color={selected ? colors.onPrimary : identityColors.black}>
        {label}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  chip: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14.5, borderWidth: 1, borderColor: identityColors.chipEdge, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary, paddingHorizontal: 24 },
  pressed: { opacity: 0.8 },
});
