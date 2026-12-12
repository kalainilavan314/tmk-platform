import * as Brightness from 'expo-brightness';
import { useEffect } from 'react';
import { Platform } from 'react-native';

/** Raise screen brightness while a code is shown; restore it afterwards. */
export function useMaxBrightness() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let prev: number | null = null;
    (async () => {
      try {
        const { status } = await Brightness.requestPermissionsAsync();
        if (status !== 'granted') return;
        prev = await Brightness.getBrightnessAsync();
        await Brightness.setBrightnessAsync(1);
      } catch {}
    })();
    return () => {
      if (prev != null) Brightness.setBrightnessAsync(prev).catch(() => {});
    };
  }, []);
}
