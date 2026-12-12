import { router } from 'expo-router';
import { LogOut, Share2 } from 'lucide-react-native';
import { View } from 'react-native';

import { Button, Card, Header, Row, Screen, SectionLabel, Segmented, ToggleRow, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { useApp, type Appearance, type Lang } from '@/store/app';
import { colors } from '@/theme/tokens';

/** P05 Account settings + "Easy use" (M44: large text, voice guide, data saver). */
export default function Settings() {
  const { t } = useT();
  const s = useApp();
  return (
    <Screen padTop={44} header={<Header back title={t('settings.title')} />}>
      <SectionLabel>{t('settings.language')}</SectionLabel>
      <Segmented<Lang>
        value={s.lang ?? 'ta'}
        onChange={s.setLang}
        options={[
          { value: 'en', label: 'English' },
          { value: 'ta', label: 'தமிழ்' },
        ]}
      />

      <SectionLabel>{t('settings.easyUse')}</SectionLabel>
      <Txt v="bodyBold" color={colors.textStrong} style={{ marginBottom: -6 }}>
        {t('settings.largeText')}
      </Txt>
      <Segmented<string>
        value={String(s.textScale)}
        onChange={(v) => s.setTextScale(Number(v))}
        options={[
          { value: '1', label: t('settings.normal') },
          { value: '1.25', label: t('settings.large') },
          { value: '1.5', label: t('settings.extraLarge') },
        ]}
      />
      <Card style={{ paddingHorizontal: 2 }}>
        <ToggleRow title={t('settings.voiceGuide')} sub={t('settings.voiceGuideSub')} value={s.voiceGuide} onChange={s.setVoiceGuide} />
        <ToggleRow title={t('settings.dataSaver')} sub={t('settings.dataSaverSub')} value={s.dataSaver} onChange={s.setDataSaver} last />
      </Card>

      <SectionLabel>{t('settings.notifications')}</SectionLabel>
      <Card style={{ paddingHorizontal: 2 }}>
        <ToggleRow title={t('settings.push')} value={s.prefs.push} onChange={(v) => s.setPref('push', v)} />
        <ToggleRow title={t('settings.sms')} value={s.prefs.sms} onChange={(v) => s.setPref('sms', v)} />
        <Row bold title={t('settings.channels')} onPress={() => router.push('/community/soon?k=channels')} last />
      </Card>

      <SectionLabel>{t('settings.appearance')}</SectionLabel>
      <Segmented<Appearance>
        value={s.appearance}
        onChange={s.setAppearance}
        options={[
          { value: 'light', label: t('settings.light') },
          { value: 'dark', label: t('settings.dark') },
          { value: 'system', label: t('settings.system') },
        ]}
      />

      <SectionLabel>{t('settings.security')}</SectionLabel>
      <Card style={{ paddingHorizontal: 2 }}>
        <ToggleRow title={t('settings.faceId')} value={s.prefs.faceId} onChange={(v) => s.setPref('faceId', v)} />
        <Row bold title={t('settings.changePassword')} onPress={() => router.push('/community/soon?k=password')} />
        <Row bold title={t('settings.devices')} onPress={() => router.push('/community/soon?k=devices')} last />
      </Card>

      <Button kind="soft" icon={Share2} label={t('card.sharePublic')} onPress={() => router.push('/card/wallet')} />
      <Button
        kind="secondary"
        icon={LogOut}
        label={t('settings.signOut')}
        onPress={() => {
          s.signOut();
          router.replace('/');
        }}
      />
      <View style={{ alignItems: 'center' }}>
        <Txt v="small" color={colors.muted}>
          {t('common.version')}
        </Txt>
      </View>
    </Screen>
  );
}
