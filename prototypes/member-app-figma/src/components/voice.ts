import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

import type { Lang } from '@/store/app';

/** Read text aloud in Tamil or English (voice guide for members who cannot read easily). */
export async function speak(text: string, lang: Lang) {
  await Speech.stop();
  Speech.speak(text, { language: lang === 'ta' ? 'ta-IN' : 'en-GB', rate: 0.9 });
}

export const stopSpeaking = () => Speech.stop();

/** Light tap feedback on important buttons (no-op on web). */
export function tap(kind: 'light' | 'success' = 'light') {
  if (Platform.OS === 'web') return;
  if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}
