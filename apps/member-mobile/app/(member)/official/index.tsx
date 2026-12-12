import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label, PlainButton } from '@/features/identity/parts';
import { CheckForm } from '@/features/official/CheckForm';
import { MisinfoReportCard } from '@/features/official/MisinfoReportCard';
import { SectionTitle, SettingsCard } from '@/features/profile/parts';
import { api } from '@/lib/api';

/**
 * M48 Check or report a statement. Checking a code or link against the signed records
 * (official_content, FR-AUT-005) opens the result; reporting suspected misinformation and the
 * member's reports with what a fact-checker decided (fact_checks) follow. A person checks every
 * report; there is no automatic score (BR-149). Each part says "not open yet" on its own while
 * its switch is off.
 */
export default function OfficialStatementsScreen() {
  const { t } = useTranslation();
  const reports = useApiQuery(() => api().listMyMisinfoReports());
  useReloadOnFocus(reports.reload);
  return (
    <StepScreen
      title={t('m.official.isThisReal')}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      footer={<PlainButton label={t('m.official.sendForFactCheck')} icon="flag-outline" color={colors.text} onPress={() => router.push('/official/report')} />}
      onRefresh={reports.reload}
      refreshing={reports.loading && reports.data !== undefined}>
      <CheckForm onCheck={(code) => router.push({ pathname: '/official/check', params: { code } })} />

      <SettingsCard
        rows={[
          {
            title: t('m.official.updatesTitle'),
            detail: t('m.official.updatesHint'),
            icon: 'document-text-outline',
            tile: { background: identityColors.infoPanel, color: identityColors.infoText },
            onPress: () => router.push('/official/updates'),
          },
        ]}
      />

      <SectionTitle>{t('m.official.seenSuspicious')}</SectionTitle>
      <Label size={13} color={colors.textMuted}>
        {`${t('m.official.intro')} ${t('m.official.personChecks')}`}
      </Label>
      <FeatureQueryView feature="official" query={reports}>
        {(items) => (
          <>
            <SectionTitle>{t('m.official.myReports')}</SectionTitle>
            {items.length === 0 ? (
              <Label size={13} color={colors.textMuted}>
                {t('m.official.none')}
              </Label>
            ) : (
              items.map((report) => <MisinfoReportCard key={report.id} report={report} onChanged={reports.reload} />)
            )}
          </>
        )}
      </FeatureQueryView>
    </StepScreen>
  );
}
