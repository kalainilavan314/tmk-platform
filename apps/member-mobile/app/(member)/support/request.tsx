import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useApiQuery } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { isSupportCategory } from '@/features/support/labels';
import { QuickExit } from '@/features/support/QuickExit';
import { RequestFlow } from '@/features/support/RequestFlow';
import { api } from '@/lib/api';

/**
 * M12 Request support, for any signed-in person: membership is never needed or asked about. The
 * request then opens as M13 with its AS- reference.
 */
export default function SupportRequestScreen() {
  const { t } = useTranslation();
  const { category } = useLocalSearchParams<{ category?: string }>();
  const home = useApiQuery(() => api().getSupportHome());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/support'));
  return (
    <StepScreen
      title={t('m.support.requestSupport')}
      subtitle={t('m.support.confidential')}
      steps={0}
      current={0}
      panelTop={45}
      gap={18}
      onBack={back}
      action={<QuickExit />}>
      <FeatureQueryView feature="support" query={home}>
        {(data) => (
          <RequestFlow
            contacts={data.emergencyContacts}
            categories={data.categories}
            initialCategory={isSupportCategory(category) ? category : null}
            onSend={async (input) => {
              const sent = await api().requestSupport(input);
              router.replace({ pathname: '/support/[id]', params: { id: sent.id, receipt: '1' } });
            }}
          />
        )}
      </FeatureQueryView>
    </StepScreen>
  );
}
