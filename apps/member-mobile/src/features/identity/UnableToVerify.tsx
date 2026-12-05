import type { IdentityReview } from '@my-people/api-client';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button, Notice } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';

import { DecisionHistory } from './DecisionHistory';
import { Label, PlainButton } from './parts';

/**
 * After "Unable to verify": the reviewer's reason, one appeal to a different reviewer while the
 * decision has not been appealed and appeals are open (FR-IDV-013), and the decision history.
 */
export function UnableToVerify({ review, appealsOpen, onBack }: { review: IdentityReview; appealsOpen: boolean; onBack: () => void }) {
  const { t } = useTranslation();
  const latest = review.history[0];
  const canAppeal = appealsOpen && latest !== undefined && !latest.appeal;

  return (
    <StepScreen
      title={t('m.verify.unableTitle')}
      subtitle={t('m.verify.receipt', { ref: review.reviewRef })}
      steps={0}
      current={0}
      panelTop={23}
      gap={24}
      onBack={onBack}
      footer={
        <>
          {canAppeal ? <Button label={t('m.verify.appealTitle')} onPress={() => router.push('/verify/appeal')} /> : null}
          {canAppeal ? (
            <PlainButton label={t('m.verify.goHome')} onPress={() => router.replace('/')} />
          ) : (
            <Button label={t('m.verify.goHome')} onPress={() => router.replace('/')} />
          )}
        </>
      }>
      <Notice tone="error" title={t(`m.verify.reason_${latest?.reasonCategory ?? 'other'}`, { defaultValue: t('m.verify.reason_other') })}>
        {latest?.note ?? ''}
      </Notice>
      {canAppeal ? (
        <Label size={13}>
          {t('m.verify.appealHint')}
        </Label>
      ) : null}
      <DecisionHistory review={review} />
    </StepScreen>
  );
}
