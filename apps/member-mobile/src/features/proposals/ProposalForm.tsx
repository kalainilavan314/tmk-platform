import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiAction, useLanguage } from '@my-people/mobile-ui';

import { HeaderButton } from '@/components/HeaderButton';
import { StepScreen } from '@/components/StepScreen';
import { AreaFields } from '@/features/area/AreaFields';
import { useAreaName } from '@/features/area/useAreaName';
import { Card, Divider, Label, Panel, PlainButton, RedButton } from '@/features/identity/parts';
import { FigmaField, FigmaSelect } from '@/features/profile/parts';
import { errorMessage, noAnswer } from '@/lib/errors';

import { chosenArea, proposalProblems, type ProposalField, type ProposalFields } from './draft';
import { LIMITS, PROPOSAL_CATEGORIES, rupees } from './labels';

type Props = {
  fields: ProposalFields;
  onChange: (change: (current: ProposalFields) => ProposalFields) => void;
  /** A new proposal names its area; a revision keeps the area it had. */
  withArea: boolean;
  /** A new proposal is kept on this phone as it is written; "Save draft" just leaves it there. */
  kept: boolean;
  onDiscard?: () => void;
  /** Leaves the form (the close tile, and "Save draft" for a kept draft). */
  onClose: () => void;
  title: string;
  /** M17's moderator reason, above a revision. */
  notice?: string | null;
  sendLabel: string;
  send: (fields: ProposalFields) => Promise<void>;
};

const STEP_FIELDS: readonly ProposalField[][] = [
  ['title', 'category', 'area'],
  ['problem', 'solution', 'benefit'],
];

/**
 * M16 New proposal in Figma's three steps: what and where, then the problem, solution, who benefits,
 * cost and evidence, then a review of every field before sending. Each field shows what is missing
 * beside it; the API checks everything again. Figma's photo and file attachments are not offered:
 * evidence is written text (a link or a description).
 */
export function ProposalForm({ fields, onChange, withArea, kept, onDiscard, onClose, title, notice, sendLabel, send }: Props) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const sending = useApiAction(send);
  const problems = proposalProblems(fields, withArea);
  const set = <K extends keyof ProposalFields>(key: K) => (value: ProposalFields[K]) => onChange((current) => ({ ...current, [key]: value }));
  const error = (field: ProposalField, words: string) => (showErrors && problems.includes(field) ? words : null);
  const stepNames = [t('m.proposals.stepAbout'), t('m.proposals.stepEvidence'), t('m.proposals.stepReview')];
  const offline = sending.error !== null && noAnswer(sending.error);

  const next = () => {
    if (problems.some((field) => STEP_FIELDS[step]?.includes(field))) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    sending.clearError();
    setStep(step + 1);
  };
  const back = () => (step > 0 ? setStep(step - 1) : onClose());

  let footer = <RedButton label={step === 0 ? t('m.proposals.nextDetails') : t('m.proposals.nextReview')} onPress={next} />;
  if (step === 2) footer = <RedButton label={sendLabel} icon="send-outline" busy={sending.busy} busyLabel={t('m.common.saving')} onPress={() => void sending.run(fields)} />;

  return (
    <StepScreen
      title={title}
      subtitle={t('m.proposals.stepOf', { step: step + 1, name: stepNames[step] })}
      steps={3}
      current={step + 1}
      panelTop={45}
      gap={16}
      onBack={back}
      action={kept ? <HeaderButton label={t('m.proposals.saveDraft')} onPress={onClose} /> : undefined}
      footer={footer}>
      {notice ? <Panel tone="amber">{`${t('m.proposals.moderatorReason')}: ${notice}`}</Panel> : null}
      {step === 0 ? (
        <>
          <FigmaField
            label={t('m.proposals.titleLabel')}
            value={fields.title}
            onChangeText={set('title')}
            placeholder={t('m.proposals.titleHint', { max: LIMITS.titleMax })}
            maxLength={LIMITS.titleMax}
            error={error('title', t('m.proposals.titleError', { min: LIMITS.titleMin }))}
          />
          <FigmaSelect
            label={t('m.proposals.category')}
            placeholder={t('m.proposals.chooseCategory')}
            selected={fields.category}
            onSelect={set('category')}
            options={PROPOSAL_CATEGORIES.map((key) => ({ key, label: t(`m.proposals.category_${key}`) }))}
            error={error('category', t('m.proposals.categoryError'))}
          />
          {withArea ? (
            <View style={styles.field}>
              <Label size={15} weight={700} color={identityColors.sectionLabel}>
                {t('m.proposals.area')}
              </Label>
              <Label size={13} color={colors.textMuted}>
                {t('m.proposals.areaHint')}
              </Label>
              <AreaFields value={fields.area} onChange={set('area')} error={error('area', t('m.proposals.areaError'))} />
            </View>
          ) : null}
        </>
      ) : null}

      {step === 1 ? (
        <>
          <FigmaField
            label={t('m.proposals.problemLabel')}
            value={fields.problem}
            onChangeText={set('problem')}
            placeholder={t('m.proposals.problemHint', { min: LIMITS.problemMin })}
            maxLength={LIMITS.problemMax}
            multiline
            error={error('problem', t('m.proposals.atLeast', { min: LIMITS.problemMin }))}
          />
          <FigmaField
            label={t('m.proposals.solutionLabel')}
            value={fields.solution}
            onChangeText={set('solution')}
            placeholder={t('m.proposals.solutionHint', { min: LIMITS.solutionMin })}
            maxLength={LIMITS.solutionMax}
            multiline
            error={error('solution', t('m.proposals.atLeast', { min: LIMITS.solutionMin }))}
          />
          <FigmaField
            label={t('m.proposals.whoBenefits')}
            value={fields.benefit}
            onChangeText={set('benefit')}
            placeholder={t('m.proposals.benefitHint', { min: LIMITS.benefitMin })}
            maxLength={LIMITS.benefitMax}
            multiline
            error={error('benefit', t('m.proposals.atLeast', { min: LIMITS.benefitMin }))}
          />
          <FigmaField
            label={t('m.proposals.costOptional')}
            value={fields.cost}
            onChangeText={(value) => set('cost')(value.replace(/\D/g, ''))}
            placeholder="LKR"
            keyboardType="number-pad"
            maxLength={LIMITS.costDigits}
          />
          <FigmaField
            label={t('m.proposals.evidenceLabel')}
            value={fields.evidence}
            onChangeText={set('evidence')}
            placeholder={t('m.proposals.evidenceHint')}
            maxLength={LIMITS.evidenceMax}
            multiline
          />
        </>
      ) : null}

      {step === 2 ? (
        <>
          <Label size={13} color={colors.textMuted}>
            {t('m.proposals.reviewIntro')}
          </Label>
          <ProposalSummary fields={fields} withArea={withArea} />
          {sending.error ? <Panel tone={offline ? 'amber' : 'grey'}>{offline ? t('m.proposals.notSentOffline') : errorMessage(t, sending.error, 'proposals')}</Panel> : null}
        </>
      ) : null}

      {showErrors && step < 2 ? (
        <Label size={13} weight={500} color={colors.error}>
          {t('m.proposals.fixErrors')}
        </Label>
      ) : null}
      {kept ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.proposals.draftKept')}
        </Label>
      ) : null}
      {onDiscard && step === 0 ? <PlainButton label={t('m.proposals.discardDraft')} color={colors.primary} onPage onPress={onDiscard} /> : null}
    </StepScreen>
  );
}

/** Everything the member wrote, as the moderators will receive it. */
function ProposalSummary({ fields, withArea }: { fields: ProposalFields; withArea: boolean }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const area = chosenArea(fields.area);
  const areaName = useAreaName(withArea && area ? `${area.level}:${area.code}` : null);
  const rows: [string, string][] = [
    [t('m.proposals.titleLabel'), fields.title.trim()],
    [t('m.proposals.category'), fields.category ? t(`m.proposals.category_${fields.category}`) : ''],
    ...(areaName ? ([[t('m.proposals.area'), areaName]] as [string, string][]) : []),
    [t('m.proposals.problemLabel'), fields.problem.trim()],
    [t('m.proposals.solutionLabel'), fields.solution.trim()],
    [t('m.proposals.whoBenefits'), fields.benefit.trim()],
    [t('m.proposals.costLabel'), fields.cost ? rupees(fields.cost, language) : t('m.proposals.notGiven')],
    [t('m.proposals.evidenceLabel'), fields.evidence.trim() || t('m.proposals.notGiven')],
  ];
  return (
    <Card style={styles.summary}>
      {rows.map(([label, value], index) => (
        <View key={label} style={styles.row}>
          {index > 0 ? <Divider /> : null}
          <Label size={13} color={colors.textMuted}>
            {label}
          </Label>
          <Label size={15} weight={500} color={identityColors.black}>
            {value}
          </Label>
        </View>
      ))}
    </Card>
  );
}

const styles = figmaStyles({
  field: { gap: 8 },
  summary: { paddingHorizontal: 12, paddingVertical: 8 },
  row: { gap: 4, paddingVertical: 4 },
});
