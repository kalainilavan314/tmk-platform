import { router } from 'expo-router';
import { Check, Pencil, Volume2 } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Card, IconButton, Pill, Row, Txt, ZigZag } from '@/components/ui';
import { speak } from '@/components/voice';
import { me } from '@/data/mock';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { colors } from '@/theme/tokens';

/** P01 My profile — red header with kolam band, two grouped lists. */
export default function Profile() {
  const insets = useSafeAreaInsets();
  const { t, l, lang } = useT();
  const voiceGuide = useApp((s) => s.voiceGuide);
  const tick = Check;
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ backgroundColor: colors.primary, paddingTop: Math.max(insets.top, 24) + 8, paddingHorizontal: 30, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 25 }}>
            <Avatar initials={me.initials} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt size={20} weight="bold" color={colors.white} numberOfLines={1}>
                {l(me.name)}
              </Txt>
              <Txt v="small" color={colors.white}>
                {me.memberId} · {l(me.gn).replace(' [GN]', '')}
              </Txt>
              <Pill label={t('card.verifiedMember')} icon />
            </View>
            <View style={{ gap: 8 }}>
              <IconButton icon={Pencil} label={t('profile.editTitle')} tone="glass" onPress={() => router.push('/profile/edit')} />
              {voiceGuide && <IconButton icon={Volume2} label={t('common.listen')} tone="glass" onPress={() => speak(t('voice.profile'), lang)} />}
            </View>
          </View>
        </View>
        <ZigZag height={28} base={colors.canvas} />

        <View style={{ paddingHorizontal: 30, paddingTop: 36, gap: 15 }}>
          <Card>
            <Row icon={tick} title={t('profile.verification')} sub={t('profile.verifiedOn', { date: lang === 'ta' ? '28 நவ' : '28 Nov' })} onPress={() => router.push('/profile/verification')} />
            <Row icon={tick} title={t('profile.activity')} sub={t('profile.activitySub')} onPress={() => router.push('/profile/activity')} />
            <Row icon={tick} title={t('profile.household')} sub={t('profile.householdSub')} onPress={() => router.push('/community/soon?k=household')} />
            <Row icon={tick} title={t('profile.certificates')} sub={t('profile.certificatesSub', { date: l(me.validTo) })} onPress={() => router.push('/community/soon?k=certificates')} last />
          </Card>
          <Card>
            <Row icon={tick} title={t('profile.settings')} sub={t('profile.settingsSub')} onPress={() => router.push('/profile/settings')} />
            <Row icon={tick} title={t('profile.privacy')} onPress={() => router.push('/profile/privacy')} />
            <Row icon={tick} title={t('profile.help')} onPress={() => router.push('/community/support')} last />
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}
