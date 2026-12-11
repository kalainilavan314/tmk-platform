import Ionicons from '@expo/vector-icons/Ionicons';
import type { SupportAppealInput, SupportDecision } from '@my-people/api-client';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, px, useApiAction, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, Panel, RedButton } from '@/features/identity/parts';
import { FigmaField, Segmented } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

import { LIMITS } from './labels';

type Kind = SupportAppealInput['kind'];

/**
 * M14 Complaint or appeal: Appeal a decision or Complaint, the decision with its date and reason, and why.
 * One per decision. Someone other than the person who made the decision looks at it within 15 working
 * days (FR-AST-010). Figma's "Attach evidence" is not shown: an appeal carries text only.
 */
export function AppealForm({
  caseId,
  caseRef,
  decisions,
  onBack,
  onSent,
}: {
  caseId: string;
  caseRef: string;
  decisions: SupportDecision[];
  onBack: () => void;
  onSent: () => void;
}) {
  const { t } = useTranslation();
  const [decisionId, setDecisionId] = useState<string | null>(decisions.length === 1 ? (decisions[0]?.id ?? null) : null);
  const [kind, setKind] = useState<Kind>('appeal');
  const [body, setBody] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const send = useApiAction(async () => {
    if (!decisionId) return;
    await api().appealSupportDecision(caseId, { decisionId, kind, body: body.trim() });
    onSent();
  });
  const short = body.trim().length < LIMITS.appealMin;
  const submit = () => {
    if (!decisionId || short) {
      setShowErrors(true);
      return;
    }
    void send.run();
  };

  return (
    <StepScreen
      title={t('m.support.appealTitle')}
      subtitle={caseRef}
      steps={0}
      current={0}
      panelTop={60}
      gap={14}
      onBack={onBack}
      footer={
        <RedButton
          label={kind === 'appeal' ? t('m.support.submitAppeal') : t('m.support.submitComplaint')}
          busy={send.busy}
          busyLabel={t('m.common.saving')}
          onPress={submit}
        />
      }>
      <Segmented<Kind>
        label={t('m.support.appealKind')}
        selected={kind}
        onSelect={setKind}
        options={[
          { key: 'appeal', label: t('m.support.appealDecision') },
          { key: 'complaint', label: t('m.support.kind_complaint') },
        ]}
      />
      <Label size={13} color={colors.textMuted}>
        {t(`m.support.kindHint_${kind}`)}
      </Label>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('m.support.whichDecision')} style={styles.decisions}>
        {decisions.map((decision) => (
          <DecisionCard
            key={decision.id}
            decision={decision}
            chosen={decisionId === decision.id}
            choosable={decisions.length > 1}
            onChoose={() => setDecisionId(decision.id)}
          />
        ))}
        {showErrors && !decisionId ? (
          <Label size={13} weight={500} color={colors.error}>
            {t('m.support.decisionError')}
          </Label>
        ) : null}
      </View>
      <FigmaField
        label={kind === 'appeal' ? t('m.support.whyDisagree') : t('m.support.appealLabel')}
        value={body}
        onChangeText={setBody}
        placeholder={t('m.support.lookAgainHint')}
        maxLength={LIMITS.appealMax}
        multiline
        error={showErrors && short ? t('m.support.atLeast', { min: LIMITS.appealMin }) : null}
      />
      {send.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, send.error, 'support')}
        </Label>
      ) : null}
      <Panel tone="info" icon="shield-checkmark-outline">
        {`${t('m.support.otherPersonDecides')} ${t('m.support.appealExplain')}`}
      </Panel>
      <Panel tone="grey">{t('m.support.criteriaNote')}</Panel>
    </StepScreen>
  );
}

/** M14's facts card (Decision, Date, Reason given); with more than one decision each card is a choice. */
function DecisionCard({
  decision,
  chosen,
  choosable,
  onChoose,
}: {
  decision: SupportDecision;
  chosen: boolean;
  choosable: boolean;
  onChoose: () => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const outcome = t(`m.support.outcome_${decision.outcome}`);
  const body = (
    <Card style={[styles.facts, chosen && choosable && styles.factsChosen]}>
      <Fact label={t('m.support.decisionLabel')} value={outcome} />
      <Divider />
      <Fact label={t('m.support.dateLabel')} value={formatDate(decision.decidedAt, language)} />
      <Divider />
      <Fact label={t('m.support.reasonGiven')} value={localized(decision.reasonEn, decision.reasonTa)} />
      {choosable ? (
        <View style={styles.choose}>
          <Ionicons name={chosen ? 'radio-button-on' : 'radio-button-off'} size={px(20)} color={chosen ? colors.primary : colors.textMuted} accessible={false} />
        </View>
      ) : null}
    </Card>
  );
  if (!choosable) return body;
  return (
    <Pressable
      onPress={onChoose}
      accessibilityRole="radio"
      accessibilityLabel={`${outcome}, ${formatDate(decision.decidedAt, language)}`}
      accessibilityState={{ checked: chosen }}
      aria-checked={chosen}>
      {body}
    </Pressable>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Label size={15} color={colors.textMuted}>
        {label}
      </Label>
      <Label size={15} weight={700} color={identityColors.black} align="right" style={styles.flex}>
        {value}
      </Label>
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  decisions: { gap: 10 },
  facts: { paddingHorizontal: 10, paddingVertical: 2 },
  factsChosen: { borderColor: colors.primary },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 },
  choose: { position: 'absolute', top: 12, right: -6 },
});
