import { ApiError, type SurveyDetail } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors, spacing } from '@my-people/design-tokens/mobile';
import { Button, formatDate, Notice, StatusTag, SurfaceCard, useApiAction, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { DetailRow } from '@/components/DetailRow';
import { FieldError } from '@/components/FieldError';
import { StepScreen } from '@/components/StepScreen';
import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

import { answersToSend, answerWords, initialAnswers, isAnswered, orderedQuestions, refusedQuestion, type Answers } from './answers';
import { QuestionInput } from './QuestionInput';

// The steps: the privacy statement first, then one question per screen, then the review.
const INTRO = -1;
// "about 2 minutes": roughly 25 seconds a question, at least a minute.
const SECONDS_PER_QUESTION = 25;

/**
 * H14 Take a survey, as Figma draws it: the survey's name with "Question 2 of 5 · about 2
 * minutes", the progress bar, the question in large type, the choices as cards, how answers are
 * reported, and Back and Next question side by side. Who it is for and how answers are used come
 * first (FR-SRV-002); everything is reviewed before Send.
 */
export function SurveyForm({ survey, onLeave }: { survey: SurveyDetail; onLeave: () => void }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const questions = orderedQuestions(survey);
  const reviewStep = questions.length;
  const [step, setStep] = useState(INTRO);
  const [answers, setAnswers] = useState<Answers>(() => initialAnswers(survey));
  const [missing, setMissing] = useState(false);
  const send = useApiAction(async () => {
    await api().submitSurveyResponse(survey.id, answersToSend(questions, answers));
    router.replace({ pathname: '/surveys/[id]/done', params: { id: survey.id } });
  });

  const title = localized(survey.titleEn, survey.titleTa);
  const minutes = Math.max(1, Math.round((questions.length * SECONDS_PER_QUESTION) / 60));
  const go = (next: number) => {
    setMissing(false);
    setStep(next);
  };

  if (step === INTRO) {
    return (
      <StepScreen
        title={title}
        subtitle={`${t('m.surveys.questionsCount', { count: questions.length })} · ${t('m.surveys.aboutMinutes', { count: minutes })}`}
        steps={0}
        current={0}
        onBack={onLeave}
        footer={
          <Button label={survey.receipt ? t('m.surveys.changeAnswers') : t('m.surveys.start')} onPress={() => go(0)} />
        }>
        <SurveyIntro survey={survey} />
      </StepScreen>
    );
  }

  if (step >= reviewStep) {
    const refused = send.error instanceof ApiError ? refusedQuestion(send.error.problems) : null;
    return (
      <StepScreen
        title={title}
        subtitle={t('m.surveys.reviewTitle')}
        steps={questions.length}
        current={questions.length}
        onBack={() => go(reviewStep - 1)}
        footer={
          <View style={styles.pair}>
            <View style={styles.half}>
              <Button label={t('m.common.back')} variant="secondary" disabled={send.busy} onPress={() => go(reviewStep - 1)} />
            </View>
            <View style={styles.half}>
              <Button label={t('m.surveys.send')} busy={send.busy} onPress={() => void send.run()} />
            </View>
          </View>
        }>
        <Label size={15} color={colors.textMuted}>
          {t('m.surveys.reviewIntro')}
        </Label>
        <SurfaceCard style={styles.reviewList}>
          {questions.map((question, index) => (
            <View key={question.id} style={[styles.reviewItem, index > 0 && styles.divider]}>
              <DetailRow
                label={t('m.surveys.questionOf', { number: index + 1, total: questions.length })}
                value={`${localized(question.promptEn, question.promptTa)}\n${answerWords(question, answers[question.id], localized, t)}`}
              />
              <Button label={t('m.surveys.change')} variant="quiet" icon="create-outline" disabled={send.busy} onPress={() => go(index)} />
            </View>
          ))}
        </SurfaceCard>
        {send.error ? <Notice tone="error">{errorMessage(t, send.error, 'surveys')}</Notice> : null}
        {refused !== null && refused <= questions.length ? (
          <Button label={t('m.surveys.goToQuestion', { number: refused })} variant="secondary" onPress={() => go(refused - 1)} />
        ) : null}
      </StepScreen>
    );
  }

  const question = questions[step];
  if (!question) return null;
  const prompt = localized(question.promptEn, question.promptTa);
  const last = step + 1 === questions.length;
  const next = () => {
    if (question.required && !isAnswered(answers[question.id])) {
      setMissing(true);
      return;
    }
    go(step + 1);
  };

  return (
    <StepScreen
      title={title}
      subtitle={`${t('m.surveys.questionOf', { number: step + 1, total: questions.length })} · ${t('m.surveys.aboutMinutes', { count: minutes })}`}
      steps={questions.length}
      current={step + 1}
      onBack={() => go(step - 1)}
      footer={
        <View style={styles.pair}>
          <View style={styles.half}>
            <Button label={t('m.common.back')} variant="secondary" onPress={() => go(step - 1)} />
          </View>
          <View style={styles.half}>
            <Button label={last ? t('m.surveys.reviewAnswers') : t('m.surveys.nextQuestion')} onPress={next} />
          </View>
        </View>
      }>
      <View style={styles.question}>
        <Label size={22} weight={700} color={identityColors.black} header>
          {prompt}
        </Label>
        <QuestionInput
          key={question.id}
          question={question}
          label={prompt}
          value={answers[question.id]}
          onChange={(value) => {
            setMissing(false);
            setAnswers((current) => {
              const nextAnswers = { ...current };
              if (value === undefined) delete nextAnswers[question.id];
              else nextAnswers[question.id] = value;
              return nextAnswers;
            });
          }}
        />
        {missing ? <FieldError text={t('m.surveys.answerRequired')} /> : null}
        <Label size={15} color={colors.textMuted} align="center">
          {localized(survey.privacyEn, survey.privacyTa)}
        </Label>
      </View>
    </StepScreen>
  );
}

/** Who the survey is for, how answers are used, and when it closes; before any question. */
function SurveyIntro({ survey }: { survey: SurveyDetail }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  return (
    <>
      {survey.anonymous ? <StatusTag tone="neutral" label={t('m.surveys.anonymous')} /> : null}
      <SurfaceCard style={styles.card}>
        <DetailRow label={t('m.surveys.audience')} value={localized(survey.audienceEn, survey.audienceTa)} />
        <DetailRow label={t('m.surveys.privacy')} value={localized(survey.privacyEn, survey.privacyTa)} />
        {survey.closesAt ? <DetailRow label={t('m.surveys.closes')} value={formatDate(survey.closesAt, language)} /> : null}
      </SurfaceCard>
      {survey.receipt ? (
        <Notice tone="info">{t('m.surveys.changingAnswers', { date: formatDate(survey.receipt.updatedAt, language) })}</Notice>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing[3] },
  // Figma 67:3172: Back and Next question side by side, 24 apart.
  pair: { flexDirection: 'row', gap: 24 },
  half: { flex: 1 },
  // Figma 67:3185: the question, the cards 16 under it, the note 16 under them.
  question: { gap: 16 },
  reviewList: { padding: 0, gap: 0, overflow: 'hidden' },
  reviewItem: { gap: spacing[1], padding: spacing[4] },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
});
