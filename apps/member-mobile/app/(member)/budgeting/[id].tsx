import type { BudgetCycle } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import {
  figmaStyles,
  formatDate,
  formatDateTime,
  monoFontFamily,
  useApiQuery,
  useLanguage,
  useLocalized,
  useMember,
  useReloadOnFocus,
} from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { RedHeader } from '@/components/RedHeader';
import { TickTimeline, type TimelineStep } from '@/components/TickTimeline';
import { useAreaName } from '@/features/area/useAreaName';
import { ConsultationNotice } from '@/features/budgeting/ConsultationNotice';
import { PHASE_PILL } from '@/features/budgeting/labels';
import { ReceiptCheck } from '@/features/budgeting/ReceiptCheck';
import { readReceipt } from '@/features/budgeting/receiptStore';
import { Card, Divider, Label, Panel, Pill, RedButton } from '@/features/identity/parts';
import { SectionTitle, SettingsCard } from '@/features/profile/parts';
import { rupees } from '@/features/proposals/labels';
import { api } from '@/lib/api';

/**
 * M24 Community budget: the cycle's budget in the red header, the three phases (projects, voting,
 * certified results), the consultation label (FR-PBG-009), what this member can do now (vote, see
 * that they took part but never their choice, check a receipt, or see the results), the rules
 * published before voting, and the projects on the ballot.
 */
export default function BudgetCycleScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const { id } = useLocalSearchParams<{ id: string }>();
  const cycle = useApiQuery(() => api().getBudgetCycle(id), [id]);
  useReloadOnFocus(cycle.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/budgeting'));
  const data = cycle.data;

  let footer = null;
  if (data && !data.participatedOn && data.phase === 'voting' && data.canVote) {
    footer = <RedButton label={t('m.budgeting.goToBallot')} icon="file-tray-outline" onPress={() => router.push({ pathname: '/budgeting/[id]/ballot', params: { id } })} />;
  } else if (data?.phase === 'results') {
    footer = <RedButton label={t('m.budgeting.seeResults')} icon="stats-chart-outline" onPress={() => router.push({ pathname: '/budgeting/[id]/results', params: { id } })} />;
  }

  return (
    <View style={styles.page}>
      <RedHeader
        title={data ? localized(data.titleEn, data.titleTa) : t('m.budgeting.communityBudget')}
        headline={data ? rupees(data.budget, language) : undefined}
        subtitle={t('m.budgeting.youHelpDecide')}
        onBack={back}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={cycle.loading && data !== undefined} onRefresh={cycle.reload} />}>
        <FeatureQueryView feature="budgeting" query={cycle}>
          {(found) => <CycleBody cycle={found} />}
        </FeatureQueryView>
      </ScrollView>
      {footer ? (
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          {footer}
        </SafeAreaView>
      ) : null}
    </View>
  );
}

/** Which of the three phases a cycle has finished (Figma's Proposals, Voting, Certified results). */
const REACHED: Record<BudgetCycle['phase'], number> = { upcoming: 1, voting: 1, counting: 2, results: 3, cancelled: 1 };

function CycleBody({ cycle }: { cycle: BudgetCycle }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const areaName = useAreaName(cycle.areaKey);
  const rules = cycle.rules;
  const reached = REACHED[cycle.phase];
  const step = (index: number, title: string, detail?: string): TimelineStep => {
    if (index < reached) return { title, detail, done: true };
    if (index === reached && cycle.phase !== 'upcoming' && cycle.phase !== 'cancelled') return { title, detail, done: false, mark: 'current' };
    return { title, detail, done: false, mark: 'upcoming' };
  };
  const steps = [
    step(0, t('m.budgeting.stepProjects'), rules.rulesPublishedAt ? t('m.budgeting.publishedOn', { date: formatDate(rules.rulesPublishedAt, language) }) : undefined),
    step(1, t('m.budgeting.stepVoting'), `${formatDate(cycle.votingOpensAt, language)} – ${formatDate(cycle.votingClosesAt, language)}`),
    step(2, t('m.budgeting.stepResults')),
  ];
  const facts: [string, string][] = [
    [t('m.budgeting.fundSource'), `${t(`m.budgeting.fund_${cycle.fundKind}`)} · ${localized(rules.fundSourceEn, rules.fundSourceTa)}`],
    ...(areaName ? ([[t('m.budgeting.area'), areaName]] as [string, string][]) : []),
    [t('m.budgeting.votingOpens'), formatDateTime(cycle.votingOpensAt, language)],
    [t('m.budgeting.votingCloses'), formatDateTime(cycle.votingClosesAt, language)],
    [t('m.budgeting.eligibility'), localized(rules.eligibilityEn, rules.eligibilityTa)],
    [t('m.budgeting.choices'), String(rules.maxChoices)],
    [t('m.budgeting.method'), t('m.budgeting.methodBody')],
    [t('m.budgeting.reference'), cycle.cycleRef],
  ];

  return (
    <>
      <View style={styles.pills}>
        <Pill tone={PHASE_PILL[cycle.phase]} label={t(`m.budgeting.phase_${cycle.phase}`)} />
      </View>
      {cycle.phase === 'cancelled' ? (
        <Panel tone="amber">{rules.statusReason ? `${t('m.budgeting.cancelledReason')}: ${rules.statusReason}` : t('m.budgeting.phase_cancelled')}</Panel>
      ) : (
        <TickTimeline steps={steps} />
      )}
      <ConsultationNotice />
      <WhatYouCanDo cycle={cycle} />
      <Label size={14} color={colors.textMuted}>
        {localized(rules.descriptionEn, rules.descriptionTa)}
      </Label>
      <Card style={styles.facts}>
        {facts.map(([label, value], index) => (
          <Fragment key={label}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.fact}>
              <Label size={13} color={colors.textMuted}>
                {label}
              </Label>
              <Label size={14} weight={700} color={identityColors.black}>
                {value}
              </Label>
            </View>
          </Fragment>
        ))}
      </Card>
      <SectionTitle>{t('m.budgeting.projectsOnBallot')}</SectionTitle>
      {cycle.projects.length === 0 ? (
        <Label size={14} color={colors.textMuted}>
          {t('m.budgeting.noProjects')}
        </Label>
      ) : (
        <SettingsCard
          rows={cycle.projects.map((project) => ({
            title: localized(project.titleEn, project.titleTa),
            detail: rupees(project.estimatedCost, language),
            icon: 'document-text-outline' as const,
            tile: { background: homeColors.updateTile, color: colors.primary },
            onPress: () => router.push({ pathname: '/budgeting/projects/[id]', params: { id: project.id } }),
          }))}
        />
      )}
    </>
  );
}

/** What this member can do in this cycle now, or why they cannot. The ballot itself is the footer button. */
function WhatYouCanDo({ cycle }: { cycle: BudgetCycle }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const member = useMember();
  const [receipt, setReceipt] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    if (cycle.participatedOn) void readReceipt(member.id, cycle.id).then((code) => live && setReceipt(code));
    return () => {
      live = false;
    };
  }, [cycle.id, cycle.participatedOn, member.id]);
  const reason = cycle.ineligibleReason ? <Panel tone="amber">{`${t('m.budgeting.ineligibleTitle')}\n${t(`m.budgeting.refusals.${cycle.ineligibleReason}`)}`}</Panel> : null;

  if (cycle.participatedOn) {
    return (
      <>
        <Panel tone="info" icon="checkmark-circle-outline">{`${t('m.budgeting.tookPartTitle')}\n${t('m.budgeting.tookPartBody', { date: formatDate(cycle.participatedOn, language) })}`}</Panel>
        <Card style={styles.receipt}>
          {receipt ? (
            <>
              <Label size={13} color={colors.textMuted}>
                {t('m.budgeting.receiptOnDevice')}
              </Label>
              <Label size={16} weight={700} style={styles.mono}>
                {receipt}
              </Label>
            </>
          ) : (
            <Label size={13} color={colors.textMuted}>
              {t('m.budgeting.receiptNotOnDevice')}
            </Label>
          )}
        </Card>
        <ReceiptCheck key={receipt ?? 'none'} cycleId={cycle.id} initialCode={receipt} />
      </>
    );
  }
  switch (cycle.phase) {
    case 'voting':
      return cycle.canVote ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.budgeting.castHint')}
        </Label>
      ) : (
        reason
      );
    case 'upcoming':
      return (
        <>
          <Panel tone="info">{t('m.budgeting.votingNotYet', { date: formatDateTime(cycle.votingOpensAt, language) })}</Panel>
          {reason}
        </>
      );
    case 'counting':
      return <Panel tone="info">{t('m.budgeting.countingBody')}</Panel>;
    default:
      return null;
  }
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  scroll: { flex: 1 },
  body: { paddingHorizontal: 29, paddingTop: 48, paddingBottom: 40, gap: 16 },
  footer: { backgroundColor: colors.card, paddingHorizontal: 29, paddingTop: 34, paddingBottom: 30, borderTopWidth: 1, borderTopColor: colors.border },
  pills: { flexDirection: 'row' },
  facts: { paddingHorizontal: 12, paddingVertical: 6 },
  fact: { gap: 2, paddingVertical: 6 },
  receipt: { gap: 4, paddingHorizontal: 14, paddingVertical: 12 },
  mono: { fontFamily: monoFontFamily },
});
