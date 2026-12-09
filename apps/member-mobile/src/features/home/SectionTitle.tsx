import { Pressable, View } from 'react-native';

import { colors } from '@my-people/design-tokens/mobile';

import { Label } from '@/features/identity/parts';
import { figmaStyles } from '@my-people/mobile-ui';

/**
 * A section's bold 15 px title, with an optional red 13 px link on the right ("All events", "See all").
 * H03 draws "Earlier" in red, hence the colour.
 */
export function SectionTitle({ title, action, onAction, color }: { title: string; action?: string; onAction?: () => void; color?: string }) {
  return (
    <View style={styles.row}>
      <Label size={15} weight={700} color={color} header style={styles.title}>
        {title}
      </Label>
      {action && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="link" hitSlop={10} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <Label size={13} weight={700} color={colors.primary}>
            {action}
          </Label>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 24 },
  title: { flex: 1 },
  action: { minHeight: 24, justifyContent: 'center' },
  pressed: { opacity: 0.7 },
});
