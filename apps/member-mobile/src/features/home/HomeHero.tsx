import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, homeColors } from '@my-people/design-tokens/mobile';
import { useApiQuery, useReloadOnFocus, figmaStyles, px } from '@my-people/mobile-ui';

import { ZigzagEdge } from '@/components/ZigzagEdge';
import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

type Props = {
  name: string;
  /** H01's line under the greeting: "Active member · Nallur"; H02 has none. */
  line?: string | null;
  /** H01 has the search button; H02 only the bell. */
  search?: boolean;
};

/**
 * The red header of Home (H01, H02): the emblem in its white disc, the gold "Welcome" over the
 * member's name, the see-through search and inbox buttons (a gold dot when something is unread),
 * then the gold zig-zag edge.
 */
export function HomeHero({ name, line, search = false }: Props) {
  const { t } = useTranslation();
  const inbox = useApiQuery(() => api().getNotifications({ limit: 1 }));
  useReloadOnFocus(inbox.reload);
  const unread = inbox.data?.unread ?? 0;

  return (
    <>
      <SafeAreaView edges={['top']} style={[styles.hero, line ? styles.heroWithLine : null]}>
        <View style={styles.top}>
          <View style={styles.greeting}>
            <View style={styles.emblem} accessible={false}>
              <View style={styles.emblemDisc} />
              <Image source={require('../../../assets/brand/logo.png')} style={styles.emblemImage} resizeMode="contain" accessible={false} />
            </View>
            <View style={styles.flex} accessibilityRole="header">
              <Label size={18} weight={700} color={homeColors.welcome}>
                {t('m.home.heroWelcome')}
              </Label>
              <Label size={22} weight={700} color={homeColors.name} style={styles.name}>
                {name}
              </Label>
            </View>
          </View>
          <View style={styles.buttons}>
            {search ? (
              <Pressable
                onPress={() => router.push('/search')}
                accessibilityRole="button"
                accessibilityLabel={t('m.search.title')}
                style={({ pressed }) => [styles.button, styles.searchButton, pressed && styles.pressed]}>
                <Ionicons name="search" size={px(24)} color={colors.onPrimary} accessible={false} />
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => router.push('/notifications')}
              accessibilityRole="button"
              accessibilityLabel={unread > 0 ? t('m.home.unread', { count: unread }) : t('m.home.notifications')}
              style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              <Ionicons name="notifications-outline" size={px(19)} color={colors.onPrimary} accessible={false} />
              {unread > 0 ? <View style={styles.dot} /> : null}
            </Pressable>
          </View>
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
  flex: { flex: 1, minWidth: 0 },
  // Figma: 42 under the emblem row on H02, 35 under H01's status line.
  hero: { backgroundColor: colors.primary, paddingHorizontal: 31, paddingTop: 22, paddingBottom: 42 },
  heroWithLine: { paddingBottom: 35 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 20 },
  emblem: { width: 55, height: 55, alignItems: 'center', justifyContent: 'center' },
  emblemDisc: { position: 'absolute', width: 53, height: 53, borderRadius: 27, backgroundColor: colors.card },
  emblemImage: { width: 55, height: 55 },
  name: { lineHeight: 26 },
  buttons: { flexDirection: 'row', gap: 14 },
  button: { width: 45, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.heroButton },
  searchButton: { width: 94 },
  pressed: { opacity: 0.75 },
  dot: { position: 'absolute', top: 14, right: 15, width: 7, height: 7, borderRadius: 4, backgroundColor: homeColors.unreadDot },
  line: { marginTop: 26 },
});
