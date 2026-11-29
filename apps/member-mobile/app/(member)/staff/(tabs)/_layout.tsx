import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { comfortableTypeScale } from '@my-people/design-tokens/mobile';
import { fontFamilyFor, tabIcon, tabOptions } from '@my-people/mobile-ui';

import { LeaveStaffButton } from '@/features/staff/LeaveStaffButton';

// The Staff section's tabs (BRD §11.30): S02 tasks, S08 check-in, S13 approvals,
// S14 alerts and S01 the role context. The owner chose one app for members and
// staff on 12 November 2026 (OD-26), so these open from the member app, and the
// header's back button returns to it.
export default function TabLayout() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const insets = useSafeAreaInsets();
  const base = tabOptions(language);

  return (
    <Tabs
      screenOptions={{
        ...base,
        // Five tabs: Tamil names such as "வருகைப் பதிவு" wrap onto a second line instead of
        // being cut with "…", so the bar is a little taller than the member tabs.
        tabBarStyle: {
          ...base.tabBarStyle,
          height: 70 + Math.max(insets.bottom, 6),
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 6),
        },
        tabBarLabel: ({ color, children }) => (
          <Text
            numberOfLines={2}
            style={{
              color,
              textAlign: 'center',
              // Use the tab's 5 px side padding too, so a word such as "எச்சரிக்கை" stays whole.
              marginHorizontal: -5,
              alignSelf: 'stretch',
              maxWidth: 200,
              fontFamily: fontFamilyFor(language, 600),
              fontSize: language === 'ta' ? comfortableTypeScale.nav.size - 2 : comfortableTypeScale.nav.size,
              lineHeight: language === 'ta' ? 14 : 15,
            }}>
            {children}
          </Text>
        ),
        headerLeft: () => <LeaveStaffButton />,
      }}>
      <Tabs.Screen name="index" options={{ title: t('s.tabs.home'), tabBarIcon: tabIcon('checkbox-outline') }} />
      <Tabs.Screen name="check-in" options={{ title: t('s.tabs.checkIn'), tabBarIcon: tabIcon('scan-outline') }} />
      <Tabs.Screen name="approvals" options={{ title: t('s.tabs.approvals'), tabBarIcon: tabIcon('clipboard-outline') }} />
      <Tabs.Screen name="alerts" options={{ title: t('s.tabs.alerts'), tabBarIcon: tabIcon('notifications-outline') }} />
      <Tabs.Screen name="profile" options={{ title: t('s.tabs.profile'), tabBarIcon: tabIcon('id-card-outline') }} />
    </Tabs>
  );
}
