import { Redirect } from 'expo-router';

import { useApp } from '@/store/app';

/** Entry: language first (BRD A01), then sign-in, then the tabs. */
export default function Index() {
  const { lang, signedIn } = useApp();
  if (!lang) return <Redirect href="/welcome" />;
  if (!signedIn) return <Redirect href="/sign-in" />;
  return <Redirect href="/(tabs)" />;
}
