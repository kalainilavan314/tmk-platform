import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { tabOptions } from '@my-people/mobile-ui';

import { MemberTabBar } from '@/components/MemberTabBar';
import { MemberTopBar } from '@/components/MemberTopBar';

/**
 * The member tabs with the Figma tab bar (Home, Events, the raised Card button, Gallery, Profile).
 * Each tab draws its own Figma header; Profile (P01) is a tab, as Figma draws it with the bar.
 */
export default function TabLayout() {
  const { t, i18n } = useTranslation();
  const base = tabOptions(i18n.language);

  return (
    <Tabs
      tabBar={(props) => <MemberTabBar {...props} />}
      screenOptions={{
        ...base,
        header: () => <MemberTopBar />,
      }}>
      <Tabs.Screen name="index" options={{ title: t('nav.home'), headerShown: false }} />
      <Tabs.Screen name="events" options={{ title: t('nav.events'), headerShown: false }} />
      <Tabs.Screen name="card" options={{ title: t('nav.card'), headerShown: false }} />
      <Tabs.Screen name="gallery" options={{ title: t('nav.gallery'), headerShown: false }} />
      <Tabs.Screen name="profile" options={{ title: t('nav.profile'), headerShown: false }} />
      {/* H04 sits inside Home: MemberTabBar gives it no button and keeps Home lit. */}
      <Tabs.Screen name="hub" options={{ title: t('m.home.hub'), headerShown: false }} />
    </Tabs>
  );
}
