import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, Notice, TextField, useApiAction, useApiQuery } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label, Panel, TextAction } from '@/features/identity/parts';
import { ChoiceCard } from '@/features/setup/ChoiceCard';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** The questions in order. Answers are kept under these keys; nothing else is asked (BR-090). */
const WORK_OPTIONS = ['farming_fishing', 'employed', 'self_employed', 'seeking_or_studying', 'prefer_not_to_say'] as const;
const QUESTIONS = ['work', 'interests'] as const;
type Question = (typeof QUESTIONS)[number];
type Answers = Record<string, string>;

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * A15 as the owner's Figma draws it: one optional question at a time under a gold progress bar, the
 * blue "fully optional" panel, answers as radio cards, "Why we ask" and Skip beside Next. Answers are
 * saved only when the member chooses to give them, and Skip works even when loading fails.
 */
export default function SurveyScreen() {
  const { t } = useTranslation();
  const answers = useApiQuery(() => api().getSurveyAnswers());
  if (answers.data === undefined) {
    return (
      <StepScreen
        title={t('m.setup.surveyTitle')}
        subtitle={t('m.setup.surveyStep', { current: 1, total: QUESTIONS.length })}
        steps={QUESTIONS.length}
        current={0}
        onBack={leave}
        footer={<Button label={t('m.setup.skip')} variant="secondary" onPress={leave} />}>
        <QueryView query={answers}>{() => null}</QueryView>
      </StepScreen>
    );
  }
  return <SurveyQuestions saved={answers.data} />;
}

function SurveyQuestions({ saved }: { saved: Answers }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<Answers>(saved);
  const [whyOpen, setWhyOpen] = useState(false);
  const question: Question = QUESTIONS[index];
  const last = index === QUESTIONS.length - 1;

  const save = useApiAction(async (final: Answers) => {
    await api().replaceSurveyAnswers(final);
    leave();
  });

  const set = (key: Question, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  const next = (answers: Answers) => {
    setWhyOpen(false);
    if (!last) setIndex(index + 1);
    else void save.run(clean(answers));
  };
  // Skip leaves this question as it was before the screen opened.
  const skip = () => {
    const kept = { ...draft };
    if (saved[question] === undefined) delete kept[question];
    else kept[question] = saved[question];
    setDraft(kept);
    next(kept);
  };
  const back = () => {
    setWhyOpen(false);
    if (index > 0) setIndex(index - 1);
    else leave();
  };

  return (
    <StepScreen
      title={t('m.setup.surveyTitle')}
      subtitle={t('m.setup.surveyStep', { current: index + 1, total: QUESTIONS.length })}
      steps={QUESTIONS.length}
      current={index + 1}
      progressColor={identityColors.progressGold}
      gap={16}
      panelTop={44}
      onBack={back}
      footer={
        <View style={styles.footer}>
          <View style={styles.half}>
            <Button label={t('m.setup.skipQuestion')} variant="secondary" disabled={save.busy} onPress={skip} />
          </View>
          <View style={styles.half}>
            <Button
              label={last ? t('m.common.save') : t('m.common.next')}
              busy={save.busy}
              busyLabel={t('m.common.saving')}
              onPress={() => next(draft)}
            />
          </View>
        </View>
      }>
      <Panel tone="info" icon="shield-checkmark-outline">
        {t('m.setup.surveyOptional')}
      </Panel>
      <Label size={26} weight={700} header>
        {t(`m.setup.question_${question}`)}
      </Label>
      {question === 'work' ? (
        <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={t('m.setup.question_work')}>
          {WORK_OPTIONS.map((option) => (
            <ChoiceCard key={option} label={t(`m.setup.work_${option}`)} selected={draft.work === option} onSelect={() => set('work', option)} />
          ))}
        </View>
      ) : (
        <View style={styles.choices}>
          <TextField
            label={t('m.setup.interests')}
            optional
            value={draft.interests ?? ''}
            onChangeText={(value) => set('interests', value)}
            multiline
            maxLength={200}
          />
          <Label size={13} color={colors.textMuted}>
            {t('m.setup.characters', { count: (draft.interests ?? '').length, max: 200 })}
          </Label>
        </View>
      )}
      <TextAction label={t('m.setup.whyWeAsk')} onPress={() => setWhyOpen((open) => !open)} align="center" />
      {whyOpen ? (
        <Panel tone="grey" icon="lock-closed-outline">
          {t(`m.setup.why_${question}`)}
        </Panel>
      ) : null}
      {save.error ? <Notice tone="error">{errorMessage(t, save.error)}</Notice> : null}
    </StepScreen>
  );
}

/**
 * What is sent: blank answers and "Prefer not to say" are not stored at all. A work answer replaces
 * the free-text "occupation" the earlier version of this screen asked, since both answer the same question.
 */
function clean(answers: Answers): Answers {
  const result: Answers = {};
  for (const [key, value] of Object.entries(answers)) {
    const trimmed = value.trim();
    if (trimmed && trimmed !== 'prefer_not_to_say') result[key] = trimmed;
  }
  if (result.work) delete result.occupation;
  return result;
}

const styles = StyleSheet.create({
  choices: { gap: 16 },
  footer: { flexDirection: 'row', gap: 24 },
  half: { flex: 1 },
});
