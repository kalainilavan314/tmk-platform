import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { ConsultationNotice } from '@/features/budgeting/ConsultationNotice';
import { CycleCard } from '@/features/budgeting/CycleCard';
import { Label } from '@/features/identity/parts';
import { SectionTitle } from '@/features/profile/parts';
import { api } from '@/lib/api';

/**
 * Community budget cycles: every published cycle, the member's own areas first; each opens M24.
 * Open to everyone; whether a member may vote is decided on the cycle and again at ballot time.
 */
export default function BudgetingScreen() {
  const { t } = useTranslation();
  const cycles = useApiQuery(() => api().listBudgetCycles());
  useReloadOnFocus(cycles.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));
  return (
    <StepScreen
      title={t('m.budgeting.communityBudget')}
      subtitle={t('m.budgeting.intro')}
      steps={0}
      current={0}
      panelTop={45}
      gap={14}
      onBack={back}
      onRefresh={cycles.reload}
      refreshing={cycles.loading && cycles.data !== undefined}>
      <ConsultationNotice />
      <FeatureQueryView feature="budgeting" query={cycles}>
        {(items) => {
          if (items.length === 0) {
            return (
              <Label size={14} color={colors.textMuted}>
                {t('m.budgeting.none')}
              </Label>
            );
          }
          const mine = items.filter((cycle) => cycle.inMyArea);
          const others = items.filter((cycle) => !cycle.inMyArea);
          return (
            <>
              {mine.length > 0 ? <SectionTitle>{t('m.budgeting.myArea')}</SectionTitle> : null}
              {mine.map((cycle) => (
                <CycleCard key={cycle.id} cycle={cycle} />
              ))}
              {others.length > 0 ? <SectionTitle>{t('m.budgeting.otherAreas')}</SectionTitle> : null}
              {others.map((cycle) => (
                <CycleCard key={cycle.id} cycle={cycle} />
              ))}
            </>
          );
        }}
      </FeatureQueryView>
    </StepScreen>
  );
}
