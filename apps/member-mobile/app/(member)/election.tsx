import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { ElectionCard } from '@/features/election/ElectionCard';
import { OfficialLinks } from '@/features/election/OfficialLinks';
import { Card, Label, Panel } from '@/features/identity/parts';
import { SectionTitle } from '@/features/profile/parts';
import { api } from '@/lib/api';

/**
 * M29 Election information, only while the election_mode switch is on (FR-ELX-001 to 004, 010;
 * BR-129, BR-131; NFR-ELC-06). Neutral and sourced: the polling day and countdown from the Election
 * Commission's publication with its document and time, notices labelled "Election Commission
 * information" or "Party information", and links to the Commission's own services. Nothing about
 * how anyone votes is asked or recorded.
 *
 * [ASSUMPTION] DEP-19: the legal opinion on election features is not recorded yet. Until it is, the
 * switch stays off in production (Gate G2); this screen shows only what the Election Commission
 * publishes, so turning it on needs Legal Counsel's sign-off, not a code change.
 */
export default function ElectionInformationScreen() {
  const { t } = useTranslation();
  const information = useApiQuery(async () => {
    const [elections, links] = await Promise.all([api().getCurrentElections(), api().getElectionOfficialLinks()]);
    return { elections, links };
  });
  useReloadOnFocus(information.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <StepScreen
      title={t('m.election.infoTitle')}
      steps={0}
      current={0}
      panelTop={56}
      gap={16}
      onBack={back}
      onRefresh={information.reload}
      refreshing={information.loading && information.data !== undefined}>
      <FeatureQueryView feature="election.info" query={information}>
        {({ elections, links }) => (
          <>
            <Panel tone="info" icon="shield-checkmark-outline">{`${t('m.election.sourcesLabel')} ${t('m.election.sourcesBody')}`}</Panel>
            {elections.length === 0 ? (
              <Card style={styles.none}>
                <Label size={15} weight={700}>
                  {t('m.election.noElection')}
                </Label>
                <Label size={14} color={colors.textMuted}>
                  {t('m.election.noElectionBody')}
                </Label>
              </Card>
            ) : (
              elections.map((election) => <ElectionCard key={election.periodRef} election={election} />)
            )}
            <SectionTitle>{t('m.election.officialLinks')}</SectionTitle>
            <Label size={13} color={colors.textMuted}>
              {t('m.election.officialLinksIntro')}
            </Label>
            <OfficialLinks links={links} />
            <Label size={13} color={colors.textMuted}>
              {t('m.election.neverAsks')}
            </Label>
          </>
        )}
      </FeatureQueryView>
    </StepScreen>
  );
}

const styles = figmaStyles({ none: { paddingHorizontal: 14, paddingVertical: 14, gap: 6 } });
