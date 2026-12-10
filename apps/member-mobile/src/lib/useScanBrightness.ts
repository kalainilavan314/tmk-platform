import * as Brightness from 'expo-brightness';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

/**
 * Full screen brightness while a code is shown for scanning (C02, E08), put back as it was when the
 * screen closes or the app leaves the foreground. Returns true when the phone would not allow it, so the
 * screen can ask the member to raise brightness themselves.
 */
export function useScanBrightness(): boolean {
  const [brightnessManual, setBrightnessManual] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;
    let foreground = AppState.currentState === 'active';
    let previous: number | null = null;
    let usedSystem = false;
    let changed = false;
    let transition = Promise.resolve();
    const restore = async () => {
      if (!changed || previous === null) return;
      changed = false;
      if (Platform.OS === 'android' && usedSystem) await Brightness.restoreSystemBrightnessAsync();
      else await Brightness.setBrightnessAsync(previous);
    };
    const brighten = async () => {
      if (changed) return;
      if (!(await Brightness.isAvailableAsync())) {
        if (mounted) setBrightnessManual(true);
        return;
      }
      previous = await Brightness.getBrightnessAsync();
      if (Platform.OS === 'android') usedSystem = await Brightness.isUsingSystemBrightnessAsync();
      if (!mounted || !foreground) return;
      await Brightness.setBrightnessAsync(1);
      changed = true;
    };
    const sync = () => {
      transition = transition.then(async () => {
        if (mounted && foreground) await brighten();
        if (!mounted || !foreground) await restore();
      }).catch(() => { if (mounted) setBrightnessManual(true); });
    };
    sync();
    const subscription = AppState.addEventListener('change', (state) => {
      foreground = state === 'active';
      sync();
    });
    return () => {
      mounted = false;
      subscription.remove();
      sync();
    };
  }, []);

  return brightnessManual;
}
