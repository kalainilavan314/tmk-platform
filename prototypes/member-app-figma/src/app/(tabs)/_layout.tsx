import { Redirect, Tabs } from 'expo-router';

import { TabBar } from '@/components/TabBar';
import { useApp } from '@/store/app';

export default function TabsLayout() {
  const signedIn = useApp((s) => s.signedIn);
  if (!signedIn) return <Redirect href="/" />;
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="events" />
      <Tabs.Screen name="card" />
      <Tabs.Screen name="gallery" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
