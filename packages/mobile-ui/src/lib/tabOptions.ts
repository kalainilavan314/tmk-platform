import { Platform } from 'react-native';

import { colors } from '@my-people/design-tokens/mobile';
import { fontFamilyFor } from '../fonts';

/**
 * The tab layout of the app's member tabs and the Staff section's tabs (the dark glass theme, 29
 * November 2026): a frosted charcoal bar with a fine edge (a 12 px backdrop blur on the web; the
 * nearly solid colour is the fallback where blur is not available), the chosen tab in cyan on a
 * deep cyan-tinted pill (tabIcon), a label under every icon, dark page-coloured headers, and the bar
 * hidden while the keyboard is open.
 */
export function tabOptions(language: string) {
  return {
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.textMuted,
    tabBarStyle: {
      backgroundColor: colors.glass,
      borderTopColor: colors.glassBorder,
      shadowColor: colors.shadow,
      shadowOpacity: 0.3,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: -2 },
      elevation: 8,
      ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(12px)' } as object) : null),
    },
    tabBarLabelStyle: { fontFamily: fontFamilyFor(language, 600) },
    tabBarHideOnKeyboard: true,
    headerStyle: { backgroundColor: colors.page },
    headerTitleStyle: { fontFamily: fontFamilyFor(language, 700), color: colors.text },
    headerShadowVisible: false,
    sceneStyle: { backgroundColor: colors.page },
  };
}
