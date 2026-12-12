import type { Tabs } from 'expo-router';
import { CalendarDays, Home, IdCard, Image as ImageIcon, UserRound, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT, type TKey } from '@/i18n';
import { colors } from '@/theme/tokens';
import { Txt } from './Txt';
import { tap } from './voice';

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const tabs: { name: string; label: TKey; icon: LucideIcon }[] = [
  { name: 'index', label: 'tabs.home', icon: Home },
  { name: 'events', label: 'tabs.events', icon: CalendarDays },
  { name: 'card', label: 'tabs.card', icon: IdCard },
  { name: 'gallery', label: 'tabs.gallery', icon: ImageIcon },
  { name: 'profile', label: 'tabs.profile', icon: UserRound },
];

/**
 * Five fixed tabs (BRD CON-01) with the raised Card button in the centre,
 * exactly as in the Figma frames: white bar, 13 bold labels, 26×6 red marker
 * above the active tab, 62 pt white disc holding a red, gold-ringed card button.
 */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const current = state.routes[state.index]?.name;
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.white,
        borderTopWidth: 1,
        borderColor: colors.border,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingTop: 10,
      }}>
      {tabs.map((tab) => {
        const focused = current === tab.name;
        const color = focused ? colors.primary : colors.text;
        const go = () => {
          tap();
          const route = state.routes.find((r: { name: string }) => r.name === tab.name);
          if (route && !focused) navigateToTab(route.key);
        };
        if (tab.name === 'card') {
          return (
            <Pressable key={tab.name} onPress={go} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={t(tab.label)} style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ marginTop: -39, width: 62, height: 62, borderRadius: 31, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
                  <tab.icon size={26} color={colors.white} strokeWidth={2} />
                </View>
              </View>
              <Txt v="smallBold" color={colors.text} style={{ marginTop: 3 }} numberOfLines={1}>
                {t(tab.label)}
              </Txt>
            </Pressable>
          );
        }
        return (
          <Pressable key={tab.name} onPress={go} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={t(tab.label)} style={{ flex: 1, alignItems: 'center', minHeight: 54 }}>
            <View style={{ position: 'absolute', top: -12, width: 26, height: 6, borderRadius: 3, backgroundColor: focused ? colors.primary : 'transparent' }} />
            <tab.icon size={26} color={color} strokeWidth={1.8} />
            <Txt v="smallBold" color={color} style={{ marginTop: 4 }} numberOfLines={1} adjustsFontSizeToFit>
              {t(tab.label)}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
