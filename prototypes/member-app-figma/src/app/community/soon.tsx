import { router } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { View } from 'react-native';

import { Button, Header, Screen, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/** Placeholder for modules scheduled after the soft launch (Phase 2 / 3). */
export default function Soon() {
  const { t } = useT();
  return (
    <Screen padTop={80} header={<Header back title={t('common.soon')} />} footer={<Button label={t('common.goHome')} onPress={() => router.navigate('/(tabs)')} />}>
      <View style={{ alignItems: 'center', gap: 16 }}>
        <View style={{ width: 98, height: 98, borderRadius: 49, backgroundColor: colors.amberSoft, borderWidth: 2, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
          <Sparkles size={36} color={colors.amberText} />
        </View>
        <Txt v="display" align="center">
          {t('common.soon')}
        </Txt>
        <Txt v="body" color={colors.muted} align="center">
          {t('common.soonBody')}
        </Txt>
      </View>
    </Screen>
  );
}
