import Ionicons from '@expo/vector-icons/Ionicons';
import type { NotificationChoices } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px, useApiAction, useApiQuery } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Card, Label, Panel, RedButton } from '@/features/identity/parts';
import { FigmaField, FigmaSwitch, SettingsCard } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

type Topic = NotificationChoices['topics'][number];

/**
 * M45 Messages and channels: push and SMS per kind of message, with "Always on" for account and review
 * notices, quiet hours (emergencies still arrive), and the number texts go to (FR-PROF-012). Figma's
 * Email chips are not shown: the app sends no email.
 */
export default function NotificationsScreen() {
  const choices = useApiQuery(() => api().getNotificationChoices());
  return <QueryView query={choices}>{(data) => <ChoicesForm initial={data} />}</QueryView>;
}

function ChoicesForm({ initial }: { initial: NotificationChoices }) {
  const { t } = useTranslation();
  const [topics, setTopics] = useState(initial.topics);
  const [quietOn, setQuietOn] = useState(Boolean(initial.quietStart && initial.quietEnd));
  const [quietStart, setQuietStart] = useState(initial.quietStart?.slice(0, 5) ?? '22:00');
  const [quietEnd, setQuietEnd] = useState(initial.quietEnd?.slice(0, 5) ?? '06:00');
  const [saved, setSaved] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile/settings'));
  const quietInvalid = quietOn && (!TIME.test(quietStart) || !TIME.test(quietEnd));
  const save = useApiAction(async () => {
    setSaved(false);
    const result = await api().updateNotificationChoices({
      topics: topics.filter((topic) => !topic.locked).map(({ topic, push, sms }) => ({ topic, push, sms })),
      quietStart: quietOn ? quietStart : null,
      quietEnd: quietOn ? quietEnd : null,
      clearQuietHours: !quietOn,
    });
    setTopics(result.topics);
    setSaved(true);
  });
  const toggle = (topic: string, channel: 'push' | 'sms') => {
    setSaved(false);
    setTopics(topics.map((item) => (item.topic === topic ? { ...item, [channel]: !item[channel] } : item)));
  };

  return (
    <StepScreen
      title={t('m.profile.channelsTitle')}
      steps={0}
      current={0}
      panelTop={40}
      gap={10}
      onBack={back}
      footer={
        <RedButton
          label={saved ? t('m.profile.saved') : t('m.profile.saveChoices')}
          busy={save.busy}
          busyLabel={t('m.common.saving')}
          disabled={quietInvalid}
          onPress={() => void save.run()}
        />
      }>
      <Label size={13} color={colors.textMuted}>
        {t('m.profile.channelsHint')}
      </Label>
      {topics.map((topic) => (
        <TopicCard key={topic.topic} topic={topic} onToggle={(channel) => toggle(topic.topic, channel)} />
      ))}

      <Card style={styles.quiet}>
        <View style={styles.quietRow}>
          <View style={styles.flex}>
            <Label size={15} weight={700}>
              {t('m.profile.quietHours')}
            </Label>
            <Label size={13} color={colors.textMuted}>
              {quietOn ? t('m.profile.quietSummary', { from: quietStart, to: quietEnd }) : t('m.profile.quietHoursHint')}
            </Label>
          </View>
          <FigmaSwitch
            value={quietOn}
            onChange={(value) => {
              setSaved(false);
              setQuietOn(value);
            }}
            label={t('m.profile.quietHours')}
          />
        </View>
        {quietOn ? (
          <View style={styles.times}>
            <View style={styles.flex}>
              <FigmaField label={t('m.profile.quietFrom')} value={quietStart} onChangeText={setQuietStart} placeholder="22:00" maxLength={5} />
            </View>
            <View style={styles.flex}>
              <FigmaField label={t('m.profile.quietTo')} value={quietEnd} onChangeText={setQuietEnd} placeholder="06:00" maxLength={5} />
            </View>
          </View>
        ) : null}
      </Card>
      {quietInvalid ? (
        <Label size={13} weight={500} color={colors.error}>
          {t('m.profile.quietHoursInvalid')}
        </Label>
      ) : null}
      {save.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, save.error)}
        </Label>
      ) : null}

      <SmsNumber />
    </StepScreen>
  );
}

/** One kind of message: its name, "Always on" when locked, and a Push and an SMS chip. */
function TopicCard({ topic, onToggle }: { topic: Topic; onToggle: (channel: 'push' | 'sms') => void }) {
  const { t } = useTranslation();
  const name = t(`m.profile.topic_${topic.topic}`);
  return (
    <Card style={styles.topic}>
      <View style={styles.topicHead}>
        <Label size={15} weight={700} color={identityColors.black} style={styles.flex}>
          {name}
        </Label>
        {topic.locked ? (
          <View style={styles.locked}>
            <Ionicons name="lock-closed-outline" size={px(13)} color={colors.textMuted} accessible={false} />
            <Label size={13} weight={700} color={colors.textMuted}>
              {t('m.profile.lockedTopic')}
            </Label>
          </View>
        ) : null}
      </View>
      <View style={styles.chips}>
        {(['push', 'sms'] as const).map((channel) => (
          <ChannelChip
            key={channel}
            label={channel === 'push' ? t('m.profile.pushLabel') : t('m.profile.smsLabel')}
            topic={name}
            on={topic[channel]}
            disabled={topic.locked}
            onPress={() => onToggle(channel)}
          />
        ))}
      </View>
    </Card>
  );
}

/** M45's 41 px channel chip: red with a tick when on, white with a grey edge when off. */
function ChannelChip({ label, topic, on, disabled, onPress }: { label: string; topic: string; on: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityLabel={`${topic}: ${label}`}
      accessibilityState={{ checked: on, disabled }}
      aria-checked={on}
      style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && styles.pressed]}>
      {on ? <Ionicons name="checkmark" size={px(15)} color={colors.onPrimary} accessible={false} /> : null}
      <Label size={15} weight={700} color={on ? colors.onPrimary : identityColors.black}>
        {label}
      </Label>
    </Pressable>
  );
}

/** Where texts go, changed only with a code (the recovery-number screen), and a note until SMS starts. */
function SmsNumber() {
  const { t } = useTranslation();
  const phone = useApiQuery(() => api().getMyRecoveryPhone());
  let number: string;
  if (phone.data) number = phone.data.phone;
  else if (phone.data === null) number = t('m.profile.smsNoNumber');
  else number = phone.loading ? t('m.common.loading') : t('m.common.loadFailed');
  return (
    <>
      <SettingsCard rows={[{ title: t('m.profile.smsNumber'), detail: number, onPress: () => router.push('/profile/recovery-number') }]} />
      <Panel tone="grey">{t('m.profile.smsNotConnected')}</Panel>
    </>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  topic: { paddingHorizontal: 9, paddingTop: 12, paddingBottom: 10, gap: 10 },
  topicHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  locked: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 24, paddingHorizontal: 12, borderRadius: 12, backgroundColor: identityColors.tagGrey },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  chip: {
    minWidth: 72,
    height: 41,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 16,
    borderRadius: 20.5,
    borderWidth: 1,
    borderColor: identityColors.chipEdge,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  quiet: { paddingHorizontal: 14, paddingVertical: 14, gap: 12 },
  quietRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  times: { flexDirection: 'row', gap: 12 },
});
