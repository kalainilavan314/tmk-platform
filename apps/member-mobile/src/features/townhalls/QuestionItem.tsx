import Ionicons from '@expo/vector-icons/Ionicons';
import type { TownHallQuestion } from '@my-people/api-client';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDateTime, px, useApiAction, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Label, Pill } from '@/features/identity/parts';
import { errorMessage } from '@/lib/errors';
import { api } from '@/lib/api';

import { minutesSeconds, QUESTION_PILL } from './labels';

/**
 * One question as M22 draws it: the vote box at the left (red once this member has voted), the
 * question, and who asked and when. One vote per member, never on one's own. The author also sees
 * the moderation state and reason. Answers show as a time in the session or as written words.
 */
export function QuestionItem({ question, canVote, onChanged }: { question: TownHallQuestion; canVote: boolean; onChanged: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const vote = useApiAction(async () => {
    await api().voteTownHallQuestion(question.id);
    onChanged();
  });
  const written = question.answerMode === 'written' && question.answerEn ? localized(question.answerEn, question.answerTa ?? '') : null;
  const votable = canVote && question.state === 'approved' && !question.mine && !question.voted;
  const asker = question.mine ? t('m.townHalls.you') : t('m.townHalls.member');
  const meta = [asker, formatDateTime(question.createdAt, language)];
  if (question.answerMode === 'live' && question.answeredAtSecond !== null) meta.push(t('m.townHalls.answeredLive', { time: minutesSeconds(question.answeredAtSecond) }));

  return (
    <View style={styles.row}>
      {question.votes !== null ? (
        <Pressable
          onPress={() => (votable && !vote.busy ? void vote.run() : undefined)}
          disabled={!votable}
          accessibilityRole="button"
          accessibilityLabel={`${t('m.townHalls.votes', { votes: question.votes })}. ${question.voted ? t('m.townHalls.voted') : t('m.townHalls.vote')}`}
          accessibilityHint={votable ? t('m.townHalls.voteHint') : undefined}
          accessibilityState={{ disabled: !votable, selected: question.voted }}
          style={({ pressed }) => [styles.vote, question.voted && styles.voted, pressed && styles.pressed]}>
          <Ionicons name="caret-up" size={px(14)} color={question.voted ? colors.onPrimary : identityColors.black} accessible={false} />
          <Label size={14} weight={700} color={question.voted ? colors.onPrimary : identityColors.black}>
            {String(question.votes)}
          </Label>
        </Pressable>
      ) : null}
      <View style={styles.body}>
        <Label size={15} weight={700} color={identityColors.black}>
          {question.body}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {meta.join(' · ')}
        </Label>
        {question.mine && question.state !== 'approved' ? <Pill tone={QUESTION_PILL[question.state]} label={t(`m.townHalls.question_${question.state}`)} /> : null}
        {question.mine && question.moderationReason ? (
          <Label size={13} color={colors.textMuted}>
            {t('m.townHalls.moderatorReason', { reason: question.moderationReason })}
          </Label>
        ) : null}
        {written ? (
          <View style={styles.answer}>
            <Label size={12} weight={700} color={colors.primary}>
              {t('m.townHalls.writtenAnswer')}
            </Label>
            <Label size={13}>{written}</Label>
          </View>
        ) : null}
        {vote.error ? (
          <Label size={13} weight={500} color={colors.error}>
            {errorMessage(t, vote.error, 'townHalls')}
          </Label>
        ) : null}
      </View>
    </View>
  );
}

const styles = figmaStyles({
  row: { flexDirection: 'row', alignItems: 'center', gap: 17, paddingHorizontal: 10, paddingVertical: 10, borderRadius: 15, backgroundColor: colors.card },
  vote: {
    width: 71,
    height: 57,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: identityColors.chipEdge,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 2,
  },
  voted: { backgroundColor: colors.primary, borderColor: colors.primary, flexDirection: 'column' },
  pressed: { opacity: 0.8 },
  body: { flex: 1, gap: 4 },
  answer: { gap: 2, marginTop: 4, paddingLeft: 10, borderLeftWidth: 3, borderLeftColor: colors.border },
});
