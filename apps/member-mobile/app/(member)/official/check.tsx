import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { useApiQuery } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { PlainButton, TextAction } from '@/features/identity/parts';
import { CheckResult } from '@/features/official/CheckResult';
import { api } from '@/lib/api';

/**
 * M48 check result: what the signed records say about a code or a check link (FR-AUT-005). Nothing
 * is labelled official unless its signature verifies; anything else may be reported to a fact-checker.
 */
export default function CheckStatementScreen() {
  const { t } = useTranslation();
  const { code = '' } = useLocalSearchParams<{ code?: string }>();
  const result = useApiQuery(() => api().checkOfficialStatement(code), [code]);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/official'));
  const verified = result.data?.status === 'verified';
  return (
    <StepScreen
      title={t('m.official.isThisReal')}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={back}
      footer={
        result.data && !verified ? (
          <PlainButton label={t('m.official.sendForFactCheck')} icon="flag-outline" color={colors.text} onPress={() => router.push('/official/report')} />
        ) : undefined
      }
      onRefresh={result.reload}
      refreshing={result.loading && result.data !== undefined}>
      <FeatureQueryView feature="official.updates" query={result}>
        {(data) => <CheckResult result={data} />}
      </FeatureQueryView>
      <TextAction label={t('m.official.checkAnother')} align="center" onPress={back} />
    </StepScreen>
  );
}
