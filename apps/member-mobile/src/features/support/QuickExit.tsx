import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

/**
 * M12 and M13's "Quick exit": for someone who may be watched while asking for help, one tap leaves the
 * private screen for Home, and the back button does not return to it.
 */
export function QuickExit() {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={() => {
        if (router.canDismiss()) router.dismissAll();
        router.replace('/');
      }}
      accessibilityRole="button"
      accessibilityLabel={t('m.support.quickExit')}
      accessibilityHint={t('m.support.quickExitHint')}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Label size={13} weight={700}>
        {t('m.support.quickExit')}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  button: {
    height: 41,
    paddingHorizontal: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
});
