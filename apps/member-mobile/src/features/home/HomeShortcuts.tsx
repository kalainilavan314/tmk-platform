import Ionicons from '@expo/vector-icons/Ionicons';
import type { HomeView } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';

import { Label } from '@/features/identity/parts';
import { figmaStyles, px } from '@my-people/mobile-ui';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Feature = HomeView['quickActions'][number];

type Shortcut = {
  key: string;
  label: string;
  icon: IconName;
  background: string;
  color: string;
  href: Href;
  feature: Feature | undefined;
};

/**
 * H01's four shortcuts: Show code (the card's live code, on red), Report issue, Contribute and
 * Community, each a 55 × 52 tile over a bold 13 px label. A service that is locked for this member
 * shows a small lock and does not open; the reason is read out (FR-HOME-008).
 */
export function HomeShortcuts({ home }: { home: HomeView }) {
  const { t } = useTranslation();
  const find = (key: string) =>
    [...home.quickActions, ...home.tabs, ...home.hub.services].find((feature) => feature.key === key);

  const shortcuts: Shortcut[] = [
    { key: 'show_code', label: t('m.home.shortcutShowCode'), icon: 'qr-code-outline', background: colors.primary, color: colors.onPrimary, href: '/card/code', feature: find('card') },
    { key: 'report_issue', label: t('m.home.shortcutReport'), icon: 'megaphone-outline', background: homeColors.shortcutAmber, color: homeColors.shortcutAmberIcon, href: '/issues/report', feature: find('report_issue') },
    { key: 'party_fund', label: t('m.home.shortcutContribute'), icon: 'wallet-outline', background: homeColors.shortcutGreen, color: homeColors.shortcutGreenIcon, href: '/fund' as unknown as Href, feature: find('party_fund') },
    { key: 'community', label: t('m.home.shortcutCommunity'), icon: 'people-outline', background: homeColors.shortcutBlue, color: homeColors.shortcutBlueIcon, href: '/hub', feature: find('community') },
  ];

  return (
    <View style={styles.row}>
      {shortcuts.map((shortcut) => {
        // A key the server did not list is treated as open: the screen it leads to checks again.
        const open = shortcut.feature?.available ?? true;
        const reason = open ? null : t(`m.home.reason_${shortcut.feature?.reason}`, { defaultValue: t('m.home.locked') });
        return (
          <Pressable
            key={shortcut.key}
            onPress={() => router.push(shortcut.href)}
            disabled={!open}
            accessibilityRole="button"
            accessibilityLabel={[shortcut.label, reason].filter(Boolean).join('. ')}
            accessibilityState={{ disabled: !open }}
            style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
            <View style={[styles.tile, { backgroundColor: shortcut.background }, !open && styles.locked]} accessible={false}>
              <Ionicons name={shortcut.icon} size={px(24)} color={shortcut.color} />
              {!open ? (
                <View style={styles.lock}>
                  <Ionicons name="lock-closed" size={px(10)} color={colors.onPrimary} />
                </View>
              ) : null}
            </View>
            <Label size={13} weight={700} color={identityColors.black} align="center" style={styles.label}>
              {shortcut.label}
            </Label>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = figmaStyles({
  // Figma 59:156: four 63 px columns 42 apart (378 wide, narrower on small phones); a longer label
  // ("Report issue") runs past its column, centred.
  row: { width: '100%', maxWidth: 378, flexDirection: 'row', justifyContent: 'space-between' },
  shortcut: { width: 63, alignItems: 'center', gap: 6 },
  label: { width: 90 },
  pressed: { opacity: 0.75 },
  tile: { width: 55, height: 52, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  locked: { opacity: 0.55 },
  lock: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.textSecondary,
  },
});
