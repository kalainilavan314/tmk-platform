import { Check, ShieldCheck } from 'lucide-react-native';
import { View } from 'react-native';

import { Button, Header, Screen, Txt } from '@/components/ui';
import { me } from '@/data/mock';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/** P03 Verification details — status and review history. */
export default function Verification() {
  const { t, lang } = useT();
  const ta = lang === 'ta';
  const history = [
    { title: t('profile.approved'), sub: ta ? '28 நவ, காலை 11:40' : '28 Nov, 11:40 AM' },
    { title: t('profile.nicBack'), sub: ta ? '27 நவ, மாலை 6:05' : '27 Nov, 6:05 PM' },
    { title: t('profile.oneItem'), sub: `${ta ? '27 நவ' : '27 Nov'} · ${t('profile.oneItemSub')}` },
    { title: t('profile.closed'), sub: t('profile.closedSub') },
  ];
  const facts: [string, string][] = [
    [t('profile.document'), t('profile.nationalId')],
    [t('profile.number'), me.nicMasked],
    [t('profile.reviewedBy'), t('profile.areaTeam')],
  ];
  return (
    <Screen padTop={36} header={<Header back title={t('profile.verificationTitle')} />} footer={<Button kind="secondary" label={t('profile.question')} />}>
      <View style={{ backgroundColor: colors.amberSoft, borderRadius: 15, borderWidth: 1.5, borderColor: colors.goldLight, borderStyle: 'dashed', alignItems: 'center', paddingVertical: 20, gap: 6 }}>
        <View style={{ width: 50, height: 50, borderRadius: 12, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
          <ShieldCheck size={28} color={colors.green} />
        </View>
        <Txt v="title">{t('profile.identityVerified')}</Txt>
        <Txt v="small" color={colors.textStrong}>
          {t('profile.receipt', { date: ta ? '28 நவ 2026' : '28 Nov 2026', id: 'VR-2026-000000' })}
        </Txt>
      </View>
      <View style={{ backgroundColor: colors.white, borderRadius: 14.5, borderWidth: 1.5, borderColor: colors.placeholder, paddingHorizontal: 14 }}>
        {facts.map(([k, v], i) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
            <Txt v="small" color={colors.muted}>
              {k}
            </Txt>
            <Txt v="smallBold">{v}</Txt>
          </View>
        ))}
      </View>
      <Txt v="bodyBold">{t('profile.history')}</Txt>
      <View style={{ backgroundColor: colors.white, borderRadius: 15, padding: 14, marginTop: -6 }}>
        {history.map((h, i) => (
          <View key={h.title} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' }}>
                <Check size={15} color={colors.white} strokeWidth={3} />
              </View>
              {i < history.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: colors.green, minHeight: 18 }} />}
            </View>
            <View style={{ flex: 1, paddingBottom: 12 }}>
              <Txt v="bodyBold">{h.title}</Txt>
              <Txt v="small" color={colors.muted}>
                {h.sub}
              </Txt>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}
