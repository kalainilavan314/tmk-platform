import Ionicons from '@expo/vector-icons/Ionicons';
import type { IssueDetail } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { Button, formatDate, Notice, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { Label } from '@/features/identity/parts';
import { FollowIssueRow } from '@/features/issues/FollowIssueRow';
import { IssuesQueryView } from '@/features/issues/IssuesQueryView';
import { IssueStatusPill } from '@/features/issues/IssueStatusPill';
import { IssueStepper } from '@/features/issues/IssueStepper';
import { MyAdditions } from '@/features/issues/MyAdditions';
import { MyReportSection } from '@/features/issues/MyReportSection';
import { PublicIssueSection } from '@/features/issues/PublicIssueSection';
import { shareText } from '@/features/referrals/copyOrShare';
import { api } from '@/lib/api';

/**
 * One screen for H06 Local issue and H09 My report and progress, as Figma draws them. Members in the
 * area see the summary card under its pink cover and status pill, the four-stage stepper and the
 * follow line, and only the moderated public summary (BR-032). The reporter sees "My report": the
 * receipt number, the stepper, the team's message and what they sent, with Add information at the
 * bottom (Figma's Withdraw report is left out: the server has no way to withdraw a report yet).
 * Everyone sees the case ID and the stepper (OD-13). Anyone who added information sees where it
 * stands and may appeal a rejection once (D12). With receipt=1 the receipt says it was received
 * (FR-RPT-014).
 */
export default function IssueScreen() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const { id, receipt } = useLocalSearchParams<{ id: string; receipt?: string }>();
  const issue = useApiQuery(() => api().getIssue(id), [id]);
  useReloadOnFocus(issue.reload);
  const [shared, setShared] = useState<'copied' | null>(null);
  const [adding, setAdding] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/issues'));

  const data = issue.data;
  const mine = data?.report ?? null;
  // H09's subtitle: the category and who may see the report.
  const reportLine = data && mine
    ? `${t(`m.issues.category_${data.category}`)} · ${mine.visibility === 'public' ? t('m.issues.visibilityPublic') : t('m.issues.visibilityTeam')}`
    : null;
  const canAdd = Boolean(mine && data?.canAddInformation && data.status !== 'needs_details' && !adding);
  const summary = data?.summaryEn ? localized(data.summaryEn, data.summaryTa ?? '') : null;
  // Only the moderated public summary is ever shared, never the reporter's own words (BR-032).
  const share =
    data && summary && data.status !== 'declined'
      ? async () => {
          const title = localized(data.titleEn, data.titleTa) || t('m.issues.untitled');
          const outcome = await shareText(t('m.issues.shareIssueMessage', { title, summary, caseNumber: data.caseNumber }));
          setShared(outcome === 'copied' ? 'copied' : null);
        }
      : null;

  return (
    <StepScreen
      title={mine ? t('m.issues.myReport') : t('m.issues.localIssue')}
      subtitle={reportLine ?? t('m.issues.publicSummary')}
      steps={0}
      current={0}
      panelTop={mine ? 32 : 38}
      gap={mine ? 20 : 16}
      onBack={back}
      footer={canAdd ? <Button label={t('m.issues.addInformation')} onPress={() => setAdding(true)} /> : undefined}
      action={
        share ? (
          <Pressable
            onPress={() => void share()}
            accessibilityRole="button"
            accessibilityLabel={t('m.issues.shareIssue')}
            hitSlop={4}
            style={({ pressed }) => [styles.share, pressed && styles.sharePressed]}>
            <Ionicons name="share-social-outline" size={20} color={colors.text} />
          </Pressable>
        ) : null
      }>
      {shared === 'copied' ? <Notice tone="success">{t('m.issues.shareIssueCopied')}</Notice> : null}
      <IssuesQueryView query={issue}>
        {(loaded) => (
          <IssueBody issue={loaded} receipt={receipt === '1'} adding={adding} onAdded={() => setAdding(false)} reload={issue.reload} />
        )}
      </IssuesQueryView>
    </StepScreen>
  );
}

type BodyProps = { issue: IssueDetail; receipt: boolean; adding: boolean; onAdded: () => void; reload: () => void };

function IssueBody({ issue, receipt, adding, onAdded, reload }: BodyProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const closingSummary = issue.closingSummaryEn ? localized(issue.closingSummaryEn, issue.closingSummaryTa ?? '') : null;

  const closing =
    issue.status === 'resolved' && closingSummary ? (
      <View style={styles.closing}>
        <Label size={15} weight={700} color={colors.text} header>
          {t('m.issues.closingTitle')}
        </Label>
        <Label size={13} color={colors.text}>
          {closingSummary}
        </Label>
        {issue.closedAt ? (
          <Label size={13} color={colors.textMuted}>
            {t('m.issues.closedOn', { date: formatDate(issue.closedAt, language) })}
          </Label>
        ) : null}
      </View>
    ) : issue.status === 'declined' ? (
      <Label size={13} color={colors.textSecondary}>
        {t('m.issues.declinedBody')}
      </Label>
    ) : null;

  if (issue.report) {
    return (
      <>
        <MyReportSection issue={issue} report={issue.report} receipt={receipt} adding={adding} onAdded={onAdded} reload={reload} />
        {closing}
        <MyAdditions additions={issue.myAdditions} reload={reload} />
      </>
    );
  }

  return (
    <>
      <View style={styles.cards}>
        <SummaryCard issue={issue} />
        <IssueStepper steps={issue.steps} stage={issue.stage} status={issue.status} />
      </View>
      {issue.canFollow || issue.following ? <FollowIssueRow issue={issue} reload={reload} /> : null}
      {closing}
      <PublicIssueSection issue={issue} reload={reload} />
      <MyAdditions additions={issue.myAdditions} reload={reload} />
    </>
  );
}

/**
 * Figma's top card: the pink cover with the status pill, the 15 px title and the 13 px summary.
 * The reporter whose report has no public summary sees their own words instead. Under it, the case
 * ID and who holds the case (OD-13), which Figma's sample leaves out.
 */
function SummaryCard({ issue }: { issue: IssueDetail }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const title = localized(issue.titleEn, issue.titleTa) || issue.report?.title || t('m.issues.untitled');
  const summary = issue.summaryEn ? localized(issue.summaryEn, issue.summaryTa ?? '') : (issue.report?.description ?? null);
  const meta = [
    `${t('m.issues.caseId')} ${issue.caseNumber}`,
    issue.responsibleTier ? `${t('m.issues.handledBy')}: ${t(`m.issues.tier_${issue.responsibleTier}`)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.card}>
      <View style={styles.cover}>
        <IssueStatusPill status={issue.status} />
      </View>
      <View style={styles.text}>
        <Label size={15} weight={700} color={colors.text} header>
          {title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {summary ?? t('m.issues.noSummary')}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {meta}
        </Label>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  share: { width: 45, height: 41, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceVariant },
  sharePressed: { backgroundColor: colors.track },
  cards: { gap: 24 },
  card: { gap: 9, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  cover: { height: 113, borderRadius: 15, paddingLeft: 12, paddingTop: 11, backgroundColor: colors.primaryContainer },
  text: { gap: 8 },
  closing: { gap: 6, padding: 10, borderRadius: 15, backgroundColor: colors.card },
});
