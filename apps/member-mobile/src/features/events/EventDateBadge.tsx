import { View } from 'react-native';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useLanguage } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

/**
 * Figma E01's date badge: 133 × 55 with 15 px corners and a fine edge, the month in white capitals on a
 * 21.5 px red strip, the day in bold black below it.
 */
export function EventDateBadge({ iso }: { iso: string }) {
  const language = useLanguage();
  const date = new Date(iso);
  const month = date.toLocaleDateString(language === 'ta' ? 'ta-LK' : 'en-GB', { month: 'short' }).toUpperCase();
  return (
    <View style={styles.badge} accessible={false}>
      <View style={styles.month}>
        <Label size={10} weight={700} color={colors.onPrimary} align="center">
          {month}
        </Label>
      </View>
      <View style={styles.day}>
        <Label size={13} weight={700} color={identityColors.black} align="center">
          {String(date.getDate())}
        </Label>
      </View>
    </View>
  );
}

const styles = figmaStyles({
  badge: { width: 133, height: 55, borderRadius: 15, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.card },
  month: { height: 21.5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  day: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
