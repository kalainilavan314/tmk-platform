import Ionicons from '@expo/vector-icons/Ionicons';
import type { AssistantMessage, AssistantRating } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px, useApiAction } from '@my-people/mobile-ui';

import { FilterChip } from '@/components/FilterChip';
import { Label, Panel, PlainButton, TextAction } from '@/features/identity/parts';
import { FigmaField } from '@/features/profile/parts';

import { ReadAloudButton } from '@/features/voice/ReadAloudButton';
import type { VoiceLanguage } from '@/features/voice/voiceTypes';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

import { Citations } from './Citations';
import { NOTE_MAX, NOTE_MIN } from './labels';

/**
 * One answer: the AI explanation (labelled as AI), the official text and sources it cites, what the
 * assistant would not do and why, and the member's rating, error report and way to a person
 * (FR-AIA-003, 004, 005, 007, 008).
 */
export function AnswerCard({
  message,
  language,
  onChanged,
  onTalkToPerson,
}: {
  message: AssistantMessage;
  language: VoiceLanguage;
  onChanged: (message: AssistantMessage) => void;
  onTalkToPerson: () => void;
}) {
  const { t } = useTranslation();
  const answered = message.outcome === 'answered';

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Ionicons name="sparkles-outline" size={px(14)} color={colors.textMuted} style={styles.noShrink} />
        <Label size={12} weight={600} color={colors.textMuted} style={styles.flex}>
          {t('m.assistant.aiExplanation')}
        </Label>
      </View>
      {!answered && message.outcome ? (
        <Label size={13} color={colors.textMuted}>
          {t(`m.assistant.outcome_${message.outcome}`)}
        </Label>
      ) : null}
      <Label size={15} weight={700} color={identityColors.black}>
        {message.body}
      </Label>
      {message.refusal ? <Panel tone="info">{t(`m.assistant.refusal_${message.refusal}`)}</Panel> : null}
      <Citations citations={message.citations} />
      {message.topics.includes('eligibility') ? <PlainButton label={t('m.assistant.askSupport')} icon="people-outline" onPress={() => router.push('/support')} /> : null}
      {message.topics.includes('election') ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.assistant.electionNote')}
        </Label>
      ) : null}
      {answered ? <Rating message={message} onChanged={onChanged} /> : null}
      <ReadAloudButton text={message.body} language={language} />
      {message.outcome !== 'failed' ? <ReportError message={message} onChanged={onChanged} /> : null}
      <TextAction label={t('m.assistant.talkToPerson')} onPress={onTalkToPerson} />
    </View>
  );
}

function Rating({ message, onChanged }: { message: AssistantMessage; onChanged: (message: AssistantMessage) => void }) {
  const { t } = useTranslation();
  const rate = useApiAction(async (rating: AssistantRating | null) => {
    onChanged(await api().rateAssistantAnswer(message.id, rating));
  });
  return (
    <View style={styles.rating}>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.assistant.rateLabel')}>
        {(['helpful', 'not_helpful'] as const).map((rating) => (
          <FilterChip
            key={rating}
            label={rating === 'helpful' ? t('m.assistant.helpful') : t('m.assistant.notHelpful')}
            selected={message.rating === rating}
            onPress={() => {
              if (!rate.busy) void rate.run(rating === message.rating ? null : rating);
            }}
          />
        ))}
      </View>
      {message.rating && !rate.error ? (
        <Label size={12} color={colors.textMuted}>
          {t('m.assistant.rated')}
        </Label>
      ) : null}
      {rate.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, rate.error, 'assistant')}
        </Label>
      ) : null}
    </View>
  );
}

function ReportError({ message, onChanged }: { message: AssistantMessage; onChanged: (message: AssistantMessage) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [showError, setShowError] = useState(false);
  const send = useApiAction(async () => {
    await api().reportAssistantError(message.id, note.trim());
    onChanged({ ...message, reported: true });
    setOpen(false);
  });

  if (message.reported) {
    return (
      <View style={styles.reported}>
        <Ionicons name="checkmark-circle-outline" size={px(16)} color={colors.success} style={styles.noShrink} />
        <Label size={13} color={colors.textMuted} style={styles.flex}>
          {`${t('m.assistant.reported')}. ${t('m.assistant.reportSent')}`}
        </Label>
      </View>
    );
  }
  if (!open) {
    return <TextAction label={t('m.assistant.reportError')} onPress={() => setOpen(true)} />;
  }
  const short = note.trim().length < NOTE_MIN;
  return (
    <View style={styles.section}>
      <FigmaField
        label={t('m.assistant.reportLabel')}
        value={note}
        onChangeText={setNote}
        placeholder={t('m.assistant.reportHint')}
        maxLength={NOTE_MAX}
        multiline
        error={showError && short ? t('m.assistant.reportTooShort') : null}
      />
      {send.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, send.error, 'assistant')}
        </Label>
      ) : null}
      <PlainButton
        label={send.busy ? t('m.common.saving') : t('m.assistant.sendReport')}
        icon="send-outline"
        onPress={() => {
          if (send.busy) return;
          if (short) {
            setShowError(true);
            return;
          }
          void send.run();
        }}
      />
      <TextAction label={t('m.common.cancel')} onPress={() => setOpen(false)} />
    </View>
  );
}

const styles = figmaStyles({
  card: { gap: 12, paddingHorizontal: 10, paddingVertical: 14, borderRadius: 15, backgroundColor: colors.card },
  head: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  noShrink: { flexShrink: 0 },
  flex: { flex: 1, minWidth: 0 },
  rating: { gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  section: { gap: 10, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 12 },
  reported: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
