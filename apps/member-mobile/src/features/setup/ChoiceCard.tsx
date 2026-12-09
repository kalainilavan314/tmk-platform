import { Pressable, View } from 'react-native';

import { colors } from '@my-people/design-tokens/mobile';

import { Label } from '@/features/identity/parts';
import { figmaStyles } from '@my-people/mobile-ui';

type Props = {
  label: string;
  selected: boolean;
  onSelect: () => void;
};

/**
 * One answer of an A15 question: a 68 px white card with Figma's fine edge, a 20 px radio ring and the
 * answer in bold 15 px. The chosen card takes a 1.5 px red edge and a filled red dot.
 */
export function ChoiceCard({ label, selected, onSelect }: Props) {
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}>
      <View style={[styles.ring, selected && styles.ringSelected]} accessible={false}>
        {selected ? <View style={styles.dot} /> : null}
      </View>
      <Label size={15} weight={700} style={styles.label}>
        {label}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  card: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    paddingLeft: 18,
    paddingRight: 10,
    paddingVertical: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  // 1.5 px edge, with half a pixel less padding so the text does not move when it is chosen.
  selected: { borderWidth: 1.5, borderColor: colors.primary, paddingLeft: 17.5, paddingRight: 9.5 },
  pressed: { backgroundColor: colors.surfaceVariant },
  ring: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  ringSelected: { borderColor: colors.textMuted },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
  label: { flex: 1 },
});
