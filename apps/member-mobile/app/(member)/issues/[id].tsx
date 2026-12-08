import type { IssueDetail } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, confirmAction, Notice, useApiAction, useApiQuery, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { Label, PlainButton } from '@/features/identity/parts';
import { FollowIssueRow } from '@/features/issues/FollowIssueRow';
import { issueErrorMessage } from '@/features/issues/issueErrors';
import { IssuesQueryView } from '@/features/issues/IssuesQueryView';
import { IssueStatusPill } from '@/features/issues/IssueStatusPill';
import { IssueStepper } from '@/features/issues/IssueStepper';
import { MyAdditions } from '@/features/issues/MyAdditions';
import { MyReportSection } from '@/features/issues/MyReportSection';
import { ShareIcon } from '@/features/issues/ReportIcons';
import { shareText } from '@/features/referrals/copyOrShare';
import { api } from '@/lib/api';

/**
 * One screen for H06 Local issue and H09 My report and progress, exactly as Figma draws them.
 * Members in the area see the summary card (pink cover, status pill, title, summary), the stepper and
 * the follow line, and only the moderated public summary (BR-032). The reporter sees "My report": the
 * receipt, the stepper and the team's message, with Add information and Withdraw report at the bottom.
 * Share sends the moderated public summary, or for the reporter their own receipt.
 */
export default function IssueScreen() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const { id } = useLocalSearchParams<{ id: string }>();
  const issue = useApiQuery(() => api().getIssue(id), [id]);
  useReloadOnFocus(issue.reload);
  const [shared, setShared] = useState<'copied' | null>(null);
  const [adding, setAdding] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/issues'));

  const data = issue.data;
  const mine = data?.report ?? null;
  // H09's subtitle: the category and who may see the report ("Roads · Public summary").
  const reportLine =
    data && mine
      ? `${t(`m.issues.category_${data.category}`)} · ${mine.visibility === 'public' ? t('m.issues.visibilityPublic') : t('m.issues.visibilityTeam')}`
      : null;
  const summary = data?.summaryEn ? localized(data.summaryEn, data.summaryTa ?? '') : null;
  // Others may share only the moderated public summary (BR-032); the reporter may always share their
  // own receipt (Figma H09 draws the share tile), which carries their title and case ID and nothing else.
  const share =
    data && (summary || mine)
      ? async () => {
          const title = localized(data.titleEn, data.titleTa) || t('m.issues.untitled');
          const message = summary
            ? t('m.issues.shareIssueMessage', { title, summary, caseNumber: data.caseNumber })
            : t('m.issues.shareReceiptMessage', { title, caseNumber: data.caseNumber });
          const outcome = await shareText(message);
          setShared(outcome === 'copied' ? 'copied' : null);
        }
      : null;

  const withdraw = useApiAction(async () => {
    const confirmed = await confirmAction({
      title: t('m.issues.withdrawTitle'),
      message: t('m.issues.withdrawBody'),
      confirmLabel: t('m.issues.withdrawReport'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (!confirmed) return;
    await api().withdrawIssueReport(id);
    issue.reload();
  });

  const canAdd = Boolean(mine && data?.canAddInformation && !adding);
  const footer =
    mine && data && (canAdd || data.canWithdraw) ? (
      <>
        {canAdd ? <Button label={t('m.issues.addInformation')} onPress={() => setAdding(true)} /> : null}
        {data.canWithdraw ? <PlainButton label={t('m.issues.withdrawReport')} onPress={() => void withdraw.run()} /> : null}
      </>
    ) : undefined;

  return (
    <StepScreen
      title={mine ? t('m.issues.myReport') : t('m.issues.localIssue')}
      subtitle={reportLine ?? t('m.issues.publicSummary')}
      steps={0}
      current={0}
      panelTop={mine ? 32 : 38}
      gap={mine ? 20 : 16}
      onBack={back}
      footer={footer}
      action={
        share ? (
          <Pressable
            onPress={() => void share()}
            accessibilityRole="button"
            accessibilityLabel={t('m.issues.shareIssue')}
            hitSlop={4}
            style={({ pressed }) => [styles.share, pressed && styles.sharePressed]}>
            <ShareIcon color={identityColors.black} />
          </Pressable>
        ) : null
      }>
      {shared === 'copied' ? <Notice tone="success">{t('m.issues.shareIssueCopied')}</Notice> : null}
      {withdraw.error ? <Notice tone="error">{issueErrorMessage(t, withdraw.error)}</Notice> : null}
      <IssuesQueryView query={issue}>
        {(loaded) =>
          loaded.report ? (
            <>
              <MyReportSection issue={loaded} report={loaded.report} adding={adding} onAdded={() => setAdding(false)} reload={issue.reload} />
              <MyAdditions additions={loaded.myAdditions} reload={issue.reload} />
            </>
          ) : (
            <LocalIssue issue={loaded} reload={issue.reload} />
          )
        }
      </IssuesQueryView>
    </StepScreen>
  );
}

/** H06: the summary card and the stepper 24 apart, then the follow line. */
function LocalIssue({ issue, reload }: { issue: IssueDetail; reload: () => void }) {
  return (
    <>
      <View style={styles.cards}>
        <SummaryCard issue={issue} />
        <IssueStepper steps={issue.steps} stage={issue.stage} status={issue.status} variant="public" />
      </View>
      {issue.canFollow || issue.following ? <FollowIssueRow issue={issue} reload={reload} /> : null}
      <MyAdditions additions={issue.myAdditions} reload={reload} />
    </>
  );
}

/** Figma's top card: the pink cover with the status pill, the 15 px title and the 13 px summary. */
function SummaryCard({ issue }: { issue: IssueDetail }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const title = localized(issue.titleEn, issue.titleTa) || t('m.issues.untitled');
  const summary = issue.summaryEn ? localized(issue.summaryEn, issue.summaryTa ?? '') : t('m.issues.noSummary');

  return (
    <View style={styles.card}>
      <View style={styles.cover}>
        <IssueStatusPill status={issue.status} shape="cover" />
      </View>
      <View style={styles.text}>
        <Label size={15} weight={700} color={identityColors.black} header>
          {title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {summary}
        </Label>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  share: { width: 45, height: 41, borderRadius: 15, overflow: 'hidden', backgroundColor: colors.page },
  sharePressed: { backgroundColor: colors.track },
  cards: { gap: 24 },
  card: { gap: 9, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  cover: { height: 113, borderRadius: 15, paddingLeft: 12, paddingTop: 11, backgroundColor: identityColors.issueCover },
  text: { gap: 8 },
});
