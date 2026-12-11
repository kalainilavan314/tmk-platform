import type { ProposalDetail } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { confirmAction, figmaStyles, formatDate, useApiAction, useApiQuery, useLanguage, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { ReceiptCard } from '@/components/ReceiptCard';
import { StepScreen } from '@/components/StepScreen';
import { TickTimeline, type TimelineStep } from '@/components/TickTimeline';
import { useAreaName } from '@/features/area/useAreaName';
import { Card, Divider, Label, Panel, PlainButton, RedButton } from '@/features/identity/parts';
import { SectionTitle, SettingsCard } from '@/features/profile/parts';
import { rupees, STAGE_STEP, WITHDRAWABLE } from '@/features/proposals/labels';
import { StageTag } from '@/features/proposals/StageTag';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/**
 * M17 Proposal detail: the stage, the title and problem, Figma's five stages (submitted, reviewed,
 * approved, funded, delivery), the decision reason and the next step in plain words, the full proposal,
 * and every change with the tier that recorded it, never a name (FR-DEV-007). The author can revise it
 * after "Needs changes" and withdraw it while it is still being considered. With receipt=1 it opens as
 * the receipt (M16). Figma's supporter count and "Add evidence" are not shown: proposals have neither.
 */
export default function ProposalScreen() {
  const { t } = useTranslation();
  const { id, receipt } = useLocalSearchParams<{ id: string; receipt?: string }>();
  const proposal = useApiQuery(() => api().getProposal(id), [id]);
  useReloadOnFocus(proposal.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/ideas/proposals'));
  const data = proposal.data;
  const withdraw = useApiAction(async () => {
    const yes = await confirmAction({
      title: t('m.proposals.withdrawTitle'),
      message: t('m.proposals.withdrawBody'),
      confirmLabel: t('m.proposals.withdraw'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (!yes || !data) return;
    await api().withdrawProposal(data.id);
    proposal.reload();
  });

  let footer;
  if (data?.mine && data.stage === 'rejected') {
    footer = <RedButton label={t('m.proposals.revise')} icon="create-outline" onPress={() => router.push({ pathname: '/ideas/proposals/new', params: { revise: data.id } })} />;
  } else if (data?.mine && WITHDRAWABLE.includes(data.stage)) {
    footer = <PlainButton label={t('m.proposals.withdraw')} color={colors.primary} onPress={() => void withdraw.run()} />;
  }

  return (
    <StepScreen
      title={t('m.proposals.detailTitle')}
      subtitle={data?.proposalRef}
      steps={0}
      current={0}
      panelTop={45}
      gap={14}
      onBack={back}
      onRefresh={proposal.reload}
      refreshing={proposal.loading && data !== undefined}
      footer={footer}>
      <FeatureQueryView feature="proposals" query={proposal}>
        {(found) => <ProposalBody proposal={found} receipt={receipt === '1'} />}
      </FeatureQueryView>
      {withdraw.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, withdraw.error, 'proposals')}
        </Label>
      ) : null}
    </StepScreen>
  );
}

function ProposalBody({ proposal, receipt }: { proposal: ProposalDetail; receipt: boolean }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const areaName = useAreaName(proposal.areaKey);
  const [details, setDetails] = useState(false);
  const reached = STAGE_STEP[proposal.stage];
  const stopped = reached === 0;
  const stage = (index: number, title: string, detail?: string): TimelineStep => {
    if (index < reached || (stopped && index === 0)) return { title, detail, done: true };
    if (index === reached && !stopped) return { title, detail, done: false, mark: 'current' };
    return { title, done: false, mark: 'upcoming' };
  };
  const steps = [
    stage(0, t('m.proposals.stageSubmitted'), formatDate(proposal.createdAt, language)),
    stage(1, t('m.proposals.stageReviewed'), proposal.publishedAt ? formatDate(proposal.publishedAt, language) : undefined),
    stage(2, t('m.proposals.stageApproved')),
    stage(3, t('m.proposals.stageFunded')),
    stage(4, t('m.proposals.stageDelivery')),
  ];
  const facts: [string, string | null][] = [
    [t('m.proposals.category'), t(`m.proposals.category_${proposal.category}`)],
    [t('m.proposals.area'), areaName],
    [t('m.proposals.solutionLabel'), proposal.solution],
    [t('m.proposals.whoBenefits'), proposal.benefit],
    [t('m.proposals.costLabel'), proposal.costEstimate ? rupees(proposal.costEstimate, language) : null],
    [t('m.proposals.evidenceLabel'), proposal.evidence],
  ];

  return (
    <>
      {receipt && proposal.mine ? (
        <ReceiptCard
          title={t('m.proposals.receiptTitle')}
          referenceLabel={t('m.proposals.reference')}
          reference={proposal.proposalRef}
          body={t('m.proposals.receiptBody')}
        />
      ) : null}
      <StageTag stage={proposal.stage} />
      <Label size={26} weight={700} header>
        {proposal.title}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {proposal.problem}
      </Label>
      <TickTimeline steps={steps} />
      <Panel tone={stopped ? 'amber' : 'info'}>
        {[proposal.stageReason ? `${t('m.proposals.decisionReason')}: ${proposal.stageReason}` : null, `${t('m.proposals.nextStep')}: ${t(`m.proposals.next_${proposal.stage}`)}`]
          .filter(Boolean)
          .join('\n')}
      </Panel>
      <SettingsCard rows={[{ title: t('m.proposals.details'), detail: t('m.proposals.detailsHint'), icon: 'document-text-outline', onPress: () => setDetails(!details) }]} />
      {details ? (
        <Card style={styles.card}>
          {facts
            .filter((fact): fact is [string, string] => Boolean(fact[1]))
            .map(([label, value], index) => (
              <View key={label} style={styles.fact}>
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
      ) : null}
      {proposal.history.length > 0 ? (
        <>
          <SectionTitle>{t('m.proposals.history')}</SectionTitle>
          <Card style={styles.card}>
            {proposal.history.map((entry, index) => (
              <Fragment key={`${entry.toStage}-${entry.occurredAt}`}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.fact}>
                  <Label size={15} weight={700}>
                    {t(`m.profile.activityState_proposal_${entry.toStage}`)}
                  </Label>
                  <Label size={13} color={colors.textMuted}>
                    {`${formatDate(entry.occurredAt, language)} · ${entry.actorTier ? t('m.proposals.recordedByTier', { tier: entry.actorTier }) : t('m.proposals.recordedByAuthor')}`}
                  </Label>
                  {entry.reason ? (
                    <Label size={13} color={colors.textMuted}>
                      {entry.reason}
                    </Label>
                  ) : null}
                </View>
              </Fragment>
            ))}
          </Card>
        </>
      ) : null}
    </>
  );
}

const styles = figmaStyles({
  card: { paddingHorizontal: 12, paddingVertical: 10 },
  fact: { gap: 4, paddingVertical: 4 },
});
