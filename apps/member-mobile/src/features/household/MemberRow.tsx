import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

/** Up to two capital letters from a name: "S. Ravi" → "SR". */
function initialsOf(name: string): string {
  const letters = name
    .split(/[\s.]+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() ?? '');
  return letters.slice(0, 2).join('') || '?';
}

/**
 * M06's member line: a 41 px gold-ringed circle with initials, the name in bold over "Adult · Spouse",
 * and a pill or chevron on the right. With `onPress` the whole line is a button.
 */
export function MemberRow({
  name,
  detail,
  right,
  onPress,
  accessibilityHint,
}: {
  name: string;
  detail: string;
  right?: ReactNode;
  onPress?: () => void;
  accessibilityHint?: string;
}) {
  const body = (
    <>
      <View style={styles.avatar} accessible={false}>
        <Label size={15} weight={600} color={identityColors.amberText}>
          {initialsOf(name)}
        </Label>
      </View>
      <View style={styles.flex}>
        <Label size={15} weight={700} color={identityColors.sectionLabel}>
          {name}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {detail}
        </Label>
      </View>
      {right}
      {onPress && !right ? <Ionicons name="chevron-forward" size={px(20)} color={colors.textMuted} accessible={false} /> : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${detail}`}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {body}
    </Pressable>
  );
}

const styles = figmaStyles({
  flex: { flex: 1, gap: 2 },
  pressed: { opacity: 0.75 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 31, minHeight: 62, paddingVertical: 6 },
  avatar: {
    width: 41,
    height: 39,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: identityColors.cameraGuide,
    backgroundColor: identityColors.amberPanel,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: identityColors.cameraGuide,
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
});
