import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState, type ComponentProps } from 'react';
import { Keyboard, Platform, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors } from '@my-people/design-tokens/mobile';

import { MemberCardIcon } from '@/components/MemberCardIcon';
import { Label } from '@/features/identity/parts';
import { figmaStyles, px } from '@my-people/mobile-ui';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ICONS: Record<string, IconName> = {
  index: 'home-outline',
  events: 'calendar-outline',
  gallery: 'image-outline',
};

/** Tab routes that belong to Home and have no button of their own. */
const HOME_SCREENS = new Set(['hub']);

/** Android lifts the bar over the keyboard; hide it while typing, as the old bar did. */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const shown = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return open;
}

/**
 * The Figma tab bar (H01): Home, Events, the raised red Card button in a white ring, Gallery and
 * Profile. The current tab is red with a short red bar above its icon; the others are near-black.
 * Profile opens the account screen on top of the tabs, as the top bar's account button did.
 */
export function MemberTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useTranslation();
  const keyboardOpen = useKeyboardOpen();
  if (keyboardOpen) return null;

  // A screen inside Home (H04 Community) keeps the bar with Home lit, as Figma draws it.
  const current = state.routes[state.index]?.name ?? 'index';
  const lit = HOME_SCREENS.has(current) ? 'index' : current;

  const items = state.routes.filter((route) => !HOME_SCREENS.has(route.name)).map((route) => {
    const focused = route.name === lit;
    const title = descriptors[route.key]?.options.title ?? route.name;
    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (route.name !== current && !event.defaultPrevented) navigateToTab(route.key);
    };
    if (route.name === 'card') {
      return (
        <Pressable
          key={route.key}
          onPress={onPress}
          accessibilityRole="tab"
          accessibilityLabel={title}
          accessibilityState={{ selected: focused }}
          aria-selected={focused}
          style={styles.item}>
          <View style={styles.cardRing}>
            <View style={styles.cardButton}>
              <MemberCardIcon color={colors.onPrimary} />
            </View>
          </View>
          <Label size={13} weight={700} align="center" color={focused ? homeColors.tabActive : homeColors.tabInactive}>
            {title}
          </Label>
        </Pressable>
      );
    }
    return (
      <TabItem
        key={route.key}
        label={title}
        icon={ICONS[route.name] ?? 'ellipse-outline'}
        focused={focused}
        onPress={onPress}
        role="tab"
      />
    );
  });

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, px(12)) }]} accessibilityRole="tablist">
      {items}
      <TabItem label={t('nav.profile')} icon="person-outline" focused={false} onPress={() => router.push('/profile')} role="button" />
    </View>
  );
}

function TabItem({ label, icon, focused, onPress, role }: { label: string; icon: IconName; focused: boolean; onPress: () => void; role: 'tab' | 'button' }) {
  const color = focused ? homeColors.tabActive : homeColors.tabInactive;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === 'tab' ? { selected: focused } : undefined}
      aria-selected={role === 'tab' ? focused : undefined}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
      <View style={[styles.indicator, focused && styles.indicatorOn]} />
      <Ionicons name={icon} size={px(20)} color={color} accessible={false} />
      <Label size={13} weight={700} align="center" color={color} style={styles.label}>
        {label}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
    paddingTop: 0,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  item: { flex: 1, minWidth: 56, minHeight: 56, alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  pressed: { opacity: 0.7 },
  indicator: { width: 26, height: 6, borderRadius: 4, marginBottom: 2, backgroundColor: 'transparent' },
  indicatorOn: { backgroundColor: homeColors.tabActive },
  label: { marginTop: 3 },
  cardRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginTop: -30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  cardButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: homeColors.cardRing,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
});
