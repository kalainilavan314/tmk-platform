import { router } from 'expo-router';
import { Lock, MessageSquareText } from 'lucide-react-native';
import { View } from 'react-native';

import { Button, Header, Pill, Screen, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/** C06 Card not available — restricted state, reason and support route. */
export function CardUnavailable({ tabbed }: { tabbed?: boolean }) {
  const { t, lang } = useT();
  const rows: [string, string][] = [
    [t('card.reason'), t('card.reasonValue')],
    [t('card.since'), lang === 'ta' ? '30 நவ 2026' : '30 Nov 2026'],
    [t('card.reference'), 'MS-2026-000000'],
  ];
  return (
    <Screen tabbed={tabbed} padTop={64} header={<Header large={tabbed} back={!tabbed} title={t('card.title')} />}>
      <View style={{ alignItems: 'center', gap: 12 }}>
        <View style={{ width: 98, height: 98, borderRadius: 49, backgroundColor: colors.amberSoft, borderWidth: 2, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
          <Lock size={34} color={colors.textStrong} />
        </View>
        <Txt v="display" align="center" style={{ marginTop: 6 }}>
          {t('card.notAvailable')}
        </Txt>
        <Txt v="small" color={colors.muted} align="center">
          {t('card.notAvailableBody')}
        </Txt>
      </View>
      <Pill label={t('card.restricted')} tint="pink" />
      <View style={{ backgroundColor: colors.white, borderRadius: 14.5, borderWidth: 1.5, borderColor: colors.placeholder, paddingHorizontal: 14, marginTop: -6 }}>
        {rows.map(([k, v], i) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 16, borderTopWidth: i ? 1 : 0, borderColor: colors.border, gap: 12 }}>
            <Txt v="small" color={colors.muted}>
              {k}
            </Txt>
            <Txt v="smallBold" style={{ flexShrink: 1 }} align="right">
              {v}
            </Txt>
          </View>
        ))}
      </View>
      <Txt v="small" color={colors.muted} align="center">
        {t('card.stillCan')}
      </Txt>
      <Button icon={MessageSquareText} label={t('card.contactSupport')} onPress={() => router.push('/community/support')} />
      <Button kind="secondary" label={t('card.requestReview')} onPress={() => router.push('/community/soon?k=review')} />
    </Screen>
  );
}
