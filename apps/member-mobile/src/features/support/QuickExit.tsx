import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { HeaderButton } from '@/components/HeaderButton';

/**
 * M12 and M13's "Quick exit": for someone who may be watched while asking for help, one tap leaves the
 * private screen for Home, and the back button does not return to it.
 */
export function QuickExit() {
  const { t } = useTranslation();
  return (
    <HeaderButton
      label={t('m.support.quickExit')}
      hint={t('m.support.quickExitHint')}
      onPress={() => {
        if (router.canDismiss()) router.dismissAll();
        router.replace('/');
      }}
    />
  );
}
