import Ionicons from '@expo/vector-icons/Ionicons';
import type { NotificationChoices } from '@my-people/api-client';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px, useApiAction, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label } from '@/features/identity/parts';
import { Segmented, SectionTitle, SettingsCard } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { chooseLanguage, type AppLanguage } from '@/lib/i18n';

/**
 * P05 Settings: the app's language, push and SMS on or off (the per-topic choices and quiet hours are under
 * "Messages and channels"), text size, and the sign-in screens, then sharing the public card.
 * Figma's Face ID switch and Light / Dark / System choice are not shown: the app has neither device unlock
 * nor a dark theme yet, so "Appearance" holds text size and data saver (M44) instead.
 */
export default function SettingsScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const choices = useApiQuery(() => api().getNotificationChoices());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

  return (
    <StepScreen title={t('m.profile.settings')} steps={0} current={0} panelTop={50} gap={14} onBack={back} onRefresh={choices.reload}>
      <SectionTitle>{t('m.profile.language')}</SectionTitle>
      <Segmented<AppLanguage>
        label={t('m.profile.language')}
        selected={language}
        onSelect={(next) => void chooseLanguage(next)}
        options={[
          { key: 'en', label: 'English' },
          { key: 'ta', label: 'தமிழ்' },
        ]}
      />

      <SectionTitle>{t('m.profile.notifications')}</SectionTitle>
      <QueryView query={choices}>{(data) => <ChannelSwitches initial={data} />}</QueryView>

      <SectionTitle>{t('m.profile.appearance')}</SectionTitle>
      <SettingsCard rows={[{ title: t('m.accessibility.title'), onPress: () => router.push('/profile/accessibility') }]} />

      <SectionTitle>{t('m.profile.securityHeading')}</SectionTitle>
      <SettingsCard
        rows={[
          { title: t('m.profile.changePassword'), onPress: () => router.push('/profile/password') },
          { title: t('m.profile.devicesSessions'), onPress: () => router.push('/profile/security') },
          { title: t('m.profile.securityAlerts'), onPress: () => router.push('/profile/security-alerts') },
        ]}
      />

      <Pressable onPress={() => router.push('/card/share')} accessibilityRole="button" style={({ pressed }) => [styles.share, pressed && styles.pressed]}>
        <Ionicons name="share-outline" size={px(22)} color={identityColors.replyText} accessible={false} />
        <Label size={18} weight={700} color={identityColors.replyText}>
          {t('m.profile.sharePublicCard')}
        </Label>
      </Pressable>
      <Label size={13} color={colors.textMuted} align="center">
        {t('m.profile.versionLine', { version: Constants.expoConfig?.version ?? '' })}
      </Label>
    </StepScreen>
  );
}

/**
 * Push and SMS for every topic the member may change, saved at once. A switch is on while every such topic
 * uses that channel; locked topics (account and safety notices) are never changed here.
 */
function ChannelSwitches({ initial }: { initial: NotificationChoices }) {
  const { t } = useTranslation();
  const [topics, setTopics] = useState(initial.topics);
  const open = topics.filter((topic) => !topic.locked);
  const on = (channel: 'push' | 'sms') => open.length > 0 && open.every((topic) => topic[channel]);
  const save = useApiAction(async (channel: 'push' | 'sms', value: boolean) => {
    const next = topics.map((topic) => (topic.locked ? topic : { ...topic, [channel]: value }));
    setTopics(next);
    try {
      const quiet = initial.quietStart && initial.quietEnd;
      const result = await api().updateNotificationChoices({
        topics: next.filter((topic) => !topic.locked).map(({ topic, push, sms }) => ({ topic, push, sms })),
        quietStart: quiet ? initial.quietStart!.slice(0, 5) : null,
        quietEnd: quiet ? initial.quietEnd!.slice(0, 5) : null,
        clearQuietHours: !quiet,
      });
      setTopics(result.topics);
    } catch (error) {
      setTopics(topics);
      throw error;
    }
  });

  return (
    <>
      <SettingsCard
        rows={[
          { title: t('m.profile.pushNotifications'), toggle: { value: on('push'), onChange: (value) => void save.run('push', value), disabled: save.busy || open.length === 0 } },
          { title: t('m.profile.smsMessages'), toggle: { value: on('sms'), onChange: (value) => void save.run('sms', value), disabled: save.busy || open.length === 0 } },
          { title: t('m.profile.channelsTitle'), onPress: () => router.push('/profile/notifications') },
        ]}
      />
      {save.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, save.error)}
        </Label>
      ) : null}
    </>
  );
}

const styles = figmaStyles({
  pressed: { opacity: 0.8 },
  share: {
    marginTop: 7,
    height: 50,
    borderRadius: 12,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: homeColors.updateTile,
  },
});
