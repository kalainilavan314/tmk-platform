import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, homeColors } from '@my-people/design-tokens/mobile';

import { ZigzagEdge } from '@/components/ZigzagEdge';
import { Label } from '@/features/identity/parts';
import { figmaStyles, px } from '@my-people/mobile-ui';

/**
 * The red header of the Figma Home section's inner screens (H04 Community and later): the
 * see-through back tile, the white 22 px title, an 18 px line under it, then the gold zig-zag edge.
 */
export function RedHeader({ title, line, onBack }: { title: string; line?: string; onBack?: () => void }) {
  const { t } = useTranslation();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <>
      <SafeAreaView edges={['top']} style={styles.hero}>
        <View style={styles.top}>
          <Pressable
            onPress={back}
            accessibilityRole="button"
            accessibilityLabel={t('m.common.back')}
            hitSlop={4}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
            <Ionicons name="chevron-back" size={px(22)} color={colors.onPrimary} accessible={false} />
          </Pressable>
          <Label size={22} weight={700} color={colors.onPrimary} header style={styles.title}>
            {title}
          </Label>
        </View>
        {line ? (
          <Label size={18} weight={500} color={colors.onPrimary} style={styles.line}>
            {line}
          </Label>
        ) : null}
      </SafeAreaView>
      <ZigzagEdge />
    </>
  );
}

const styles = figmaStyles({
  // Figma: the back tile 6 px under the status bar, the line 28 px under it, 22 px above the edge.
  hero: { backgroundColor: colors.primary, paddingHorizontal: 32, paddingTop: 6, paddingBottom: 22 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  back: { width: 45, height: 41, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.heroButton },
  pressed: { opacity: 0.75 },
  title: { flex: 1 },
  line: { marginTop: 28 },
});
