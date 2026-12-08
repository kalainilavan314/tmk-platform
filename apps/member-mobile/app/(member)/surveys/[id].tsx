import type { SurveyDetail } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { formatDateTime, Notice, useApiQuery, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { DetailRow } from '@/components/DetailRow';
import { FeatureQueryView } from '@/components/FeatureQueryView';
import { ReceiptCard } from '@/components/ReceiptCard';
import { StepScreen } from '@/components/StepScreen';
import { SurveyForm } from '@/features/surveys/SurveyForm';
import { api } from '@/lib/api';

/**
 * H14 Take a survey. While it can be answered the form opens (with the earlier answers when changes
 * are allowed); once answered without changes allowed, or once it closed, the receipt shows instead
 * (FR-SRV-005).
 */
export default function SurveyScreen() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const { id } = useLocalSearchParams<{ id: string }>();
  const survey = useApiQuery(() => api().getSurvey(id), [id]);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/surveys'));

  if (survey.data?.canAnswer) return <SurveyForm survey={survey.data} onLeave={back} />;
  return (
    <StepScreen
      title={survey.data ? localized(survey.data.titleEn, survey.data.titleTa) : t('m.surveys.title')}
      steps={0}
      current={0}
      onBack={back}>
      <FeatureQueryView feature="surveys" query={survey}>
        {(data) => <SurveyAnswered survey={data} />}
      </FeatureQueryView>
    </StepScreen>
  );
}

function SurveyAnswered({ survey }: { survey: SurveyDetail }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  if (!survey.receipt) return <Notice tone="info">{t('m.surveys.closedBody')}</Notice>;
  return (
    <ReceiptCard
      title={t('m.surveys.answeredTitle')}
      referenceLabel={t('m.surveys.receiptNumber')}
      reference={survey.receipt.receiptRef}
      body={survey.state === 'open' ? t('m.surveys.noChanges') : t('m.surveys.closedAnswered')}>
      <DetailRow label={t('m.surveys.surveyName')} value={localized(survey.titleEn, survey.titleTa)} />
      <DetailRow label={t('m.surveys.sentOn')} value={formatDateTime(survey.receipt.updatedAt, language)} />
      <DetailRow label={t('m.surveys.whatNext')} value={localized(survey.nextStepsEn, survey.nextStepsTa)} />
    </ReceiptCard>
  );
}
