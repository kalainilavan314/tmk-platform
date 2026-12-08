import type { IssueDetail, MyIssueReport } from '@my-people/api-client';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { formatDate, formatSentAt, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

import { AddInformationForm } from './AddInformationForm';
import { ClosureResponse } from './ClosureResponse';
import { IssueStepper } from './IssueStepper';

type Props = {
  issue: IssueDetail;
  report: MyIssueReport;
  /** The footer's Add information was pressed: the form opens under the team's message. */
  adding: boolean;
  onAdded: () => void;
  reload: () => void;
};

/**
 * H09 My report and progress, only for the reporter, exactly as Figma draws it: the receipt number in
 * the gold dashed box, the stepper, then the team message: the GN coordinator's question to answer
 * (FR-WEB-016), a join with another case, or the next step in plain words. Add information (the
 * footer) opens the form here; a closed report can be confirmed or reopened (FR-RPT-016), and the
 * closing summary shows once it is resolved.
 */
export function MyReportSection({ issue, report, adding, onAdded, reload }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const question = issue.status === 'needs_details' ? report.returnedQuestion : null;
  const message = question
    ? question
    : report.linkedTo
      ? t('m.issues.linkedBody', { caseNumber: report.linkedTo })
      : report.nextStep
        ? t(`m.issues.next_${report.nextStep}`)
        : null;
  const closingSummary =
    issue.status === 'resolved' && issue.closingSummaryEn ? localized(issue.closingSummaryEn, issue.closingSummaryTa ?? '') : null;

  return (
    <>
      <ReceiptBox caseNumber={issue.caseNumber} sentAt={report.createdAt} />
      <IssueStepper steps={issue.steps} stage={issue.stage} status={issue.status} variant="mine" />
      {message ? <TeamMessage body={message} /> : null}

      {adding && issue.canAddInformation ? (
        <AddInformationForm
          issueId={issue.id}
          mode={question ? 'reply' : 'add'}
          onSent={() => {
            onAdded();
            reload();
          }}
        />
      ) : null}

      {closingSummary ? (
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
      ) : null}
      <ClosureResponse issueId={issue.id} report={report} onAnswered={reload} />
    </>
  );
}

/** Figma's gold dashed receipt: "Receipt number", the case number, and when it was sent. */
function ReceiptBox({ caseNumber, sentAt }: { caseNumber: string; sentAt: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  return (
    <View style={styles.receipt} accessible accessibilityLabel={`${t('m.issues.receiptNumber')} ${caseNumber}`}>
      <Label size={13} weight={500} color={colors.textMuted} align="center">
        {t('m.issues.receiptNumber')}
      </Label>
      <Label size={18} weight={600} color={colors.text} align="center">
        {caseNumber}
      </Label>
      <Label size={13} weight={500} color={colors.textMuted} align="center">
        {t('m.issues.sentOn', { date: formatSentAt(sentAt, language) })}
      </Label>
    </View>
  );
}

/** Figma's Team message card: the gold "TM" mark, "Team message" and what the team says. */
function TeamMessage({ body }: { body: string }) {
  const { t } = useTranslation();
  return (
    <View style={styles.message} accessible accessibilityLabel={`${t('m.issues.teamMessage')}. ${body}`}>
      <View style={styles.mark}>
        <Label size={13} weight={700} color={identityColors.amberText} align="center">
          {t('m.issues.teamInitials')}
        </Label>
      </View>
      <View style={styles.flex}>
        <Label size={15} weight={700} color={identityColors.black}>
          {t('m.issues.teamMessage')}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {body}
        </Label>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  receipt: {
    minHeight: 101,
    gap: 7,
    paddingTop: 10,
    paddingBottom: 20,
    paddingHorizontal: 10,
    borderRadius: 15,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: identityColors.receiptEdge,
    backgroundColor: identityColors.receiptPanel,
    justifyContent: 'center',
  },
  message: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    padding: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.cardEdgeStrong,
    backgroundColor: colors.card,
  },
  // Figma 63:2115: a round amber mark with a gold edge, 10 px round the initials.
  mark: {
    padding: 10,
    borderRadius: 161,
    borderWidth: 1,
    borderColor: identityColors.progressGold,
    backgroundColor: identityColors.amberPanel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closing: { gap: 6, padding: 10, borderRadius: 15, backgroundColor: colors.card },
});
