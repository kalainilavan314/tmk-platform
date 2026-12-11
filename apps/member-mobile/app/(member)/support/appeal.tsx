import type { MySupportRequest } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { useApiQuery } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label } from '@/features/identity/parts';
import { AppealForm } from '@/features/support/AppealForm';
import { api } from '@/lib/api';

/**
 * M14 Complaint or appeal, opened from a case (M13): one per decision. Someone other than the person who
 * made the decision looks at it within 15 working days (FR-AST-010). Sending returns to the case.
 */
export default function SupportAppealScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const request = useApiQuery(() => api().getMySupportRequest(id), [id]);
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/support/[id]', params: { id } }));
  return (
    <FeatureQueryView feature="support" query={request}>
      {(data) => <Appeal request={data} onBack={back} />}
    </FeatureQueryView>
  );
}

function Appeal({ request, onBack }: { request: MySupportRequest; onBack: () => void }) {
  const { t } = useTranslation();
  const appealed = new Set(request.appeals.map((appeal) => appeal.decisionId));
  const open = request.decisions.filter((decision) => !appealed.has(decision.id));
  return open.length > 0 ? (
    <AppealForm caseId={request.id} caseRef={request.caseRef} decisions={open} onBack={onBack} onSent={onBack} />
  ) : (
    <StepScreen title={t('m.support.appealTitle')} subtitle={request.caseRef} steps={0} current={0} panelTop={45} onBack={onBack}>
      <Label size={15} color={colors.textMuted}>
        {t('m.support.noDecision')}
      </Label>
    </StepScreen>
  );
}
