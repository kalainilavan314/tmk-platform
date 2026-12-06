import Ionicons from '@expo/vector-icons/Ionicons';
import type { IssueDetail, MyIssueReport } from '@my-people/api-client';
import { Fragment, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { formatDateTime, Notice, useLanguage } from '@my-people/mobile-ui';

import { Divider, Label } from '@/features/identity/parts';

import { AddInformationForm } from './AddInformationForm';
import { ClosureResponse } from './ClosureResponse';
import { IssueStepper } from './IssueStepper';

type Props = {
  issue: IssueDetail;
  report: MyIssueReport;
  /** Opened straight after sending (FR-RPT-014): the receipt says the report was received. */
  receipt: boolean;
  /** The footer's Add information was pressed: the form opens under the team's message. */
  adding: boolean;
  onAdded: () => void;
  reload: () => void;
};

/**
 * H09 My report and progress, only for the reporter, as Figma draws it: the receipt number in the
 * gold dashed box, the four-stage stepper, then the team's message (a question from the GN
 * coordinator to answer, FR-WEB-016, or the next step in plain words). Under Figma's frame: a join
 * with another case, the closure to rate or challenge (FR-RPT-016) and what they sent.
 */
export function MyReportSection({ issue, report, receipt, adding, onAdded, reload }: Props) {
  const { t } = useTranslation();
  const [replied, setReplied] = useState(false);
  const question = issue.status === 'needs_details' ? report.returnedQuestion : null;

  return (
    <>
      <ReceiptBox caseNumber={issue.caseNumber} sentAt={report.createdAt} receipt={receipt} />

      {report.linkedTo ? (
        <Notice tone="info" title={t('m.issues.linkedTitle', { caseNumber: report.linkedTo })}>
          {t('m.issues.linkedBody', { caseNumber: report.linkedTo })}
        </Notice>
      ) : null}

      <IssueStepper steps={issue.steps} stage={issue.stage} status={issue.status} />

      {replied ? <Notice tone="success">{t('m.issues.replySent')}</Notice> : null}
      {question ? (
        <TeamMessage title={t('m.issues.questionTitle')} body={question} />
      ) : report.nextStep ? (
        <TeamMessage title={t('m.issues.nextStep')} body={t(`m.issues.next_${report.nextStep}`)} />
      ) : null}

      {question && issue.canAddInformation ? (
        <AddInformationForm
          issueId={issue.id}
          mode="reply"
          onSent={() => {
            setReplied(true);
            reload();
          }}
        />
      ) : null}
      {adding && !question && issue.canAddInformation ? (
        <AddInformationForm
          issueId={issue.id}
          mode="add"
          onSent={() => {
            onAdded();
            reload();
          }}
        />
      ) : null}

      <ClosureResponse issueId={issue.id} report={report} onAnswered={reload} />

      <SentReport report={report} />
    </>
  );
}

/** Figma's gold dashed receipt: the case number large in the middle, when it was sent under it. */
function ReceiptBox({ caseNumber, sentAt, receipt }: { caseNumber: string; sentAt: string; receipt: boolean }) {
  const { t } = useTranslation();
  const language = useLanguage();
  return (
    <View style={styles.receipt}>
      {receipt ? (
        <View style={styles.received} accessibilityLiveRegion="polite">
          <Ionicons name="checkmark-circle" size={18} color={colors.successText} accessible={false} />
          <Label size={15} weight={700} color={colors.successText} header>
            {t('m.issues.receiptTitle')}
          </Label>
        </View>
      ) : null}
      <View accessible accessibilityLabel={`${t('m.issues.receiptNumber')} ${caseNumber}`} style={styles.receiptText}>
        <Label size={13} weight={500} color={colors.textMuted} align="center">
          {t('m.issues.receiptNumber')}
        </Label>
        <Label size={18} weight={600} color={colors.text} align="center">
          {caseNumber}
        </Label>
      </View>
      <Label size={13} weight={500} color={colors.textMuted} align="center">
        {t('m.issues.sentOn', { date: formatDateTime(sentAt, language) })}
      </Label>
    </View>
  );
}

/** Figma's message card: the gold round mark, who speaks and what they say. */
function TeamMessage({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.message}>
      <View style={styles.mark} accessible={false}>
        <Ionicons name="chatbubble-ellipses-outline" size={18} color={identityColors.amberText} />
      </View>
      <View style={styles.flex}>
        <Label size={15} weight={700} color={colors.text}>
          {title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {body}
        </Label>
      </View>
    </View>
  );
}

/** What the reporter sent, in their own words, on H08's lined rows, and who may see it. */
function SentReport({ report }: { report: MyIssueReport }) {
  const { t } = useTranslation();
  const place = report.locationKind === 'my_gn' ? t('m.issues.placeMyGn') : (report.locationText ?? '');
  const publicState = report.visibility === 'public' && report.publicState !== 'none' ? report.publicState : null;
  const rows = [
    { key: 'title', label: t('m.issues.titleLabel'), value: report.title },
    { key: 'place', label: t('m.issues.place'), value: place },
    {
      key: 'photos',
      label: t('m.issues.photos'),
      value: report.photos > 0 ? t('m.issues.photoAttached', { count: report.photos }) : t('m.issues.noPhoto'),
    },
    {
      key: 'visibility',
      label: t('m.issues.visibilityShort'),
      value: report.visibility === 'public' ? t('m.issues.visibilityPublic') : t('m.issues.visibilityTeam'),
    },
  ].filter((row) => row.value);

  return (
    <View style={styles.card}>
      <Label size={15} weight={700} color={colors.text} header>
        {t('m.issues.whatYouSent')}
      </Label>
      <View style={styles.rows}>
        {rows.map((row, index) => (
          <Fragment key={row.key}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.row} accessible accessibilityLabel={`${row.label}: ${row.value}`}>
              <Label size={15} color={colors.textMuted}>
                {row.label}
              </Label>
              <Label size={15} weight={700} color={colors.text} align="right" style={styles.flex}>
                {row.value}
              </Label>
            </View>
          </Fragment>
        ))}
        <Label size={15} color={colors.text}>
          {report.description}
        </Label>
        {publicState ? (
          <Label size={13} color={colors.textMuted}>
            {t(`m.issues.publicState_${publicState}`, { defaultValue: publicState })}
          </Label>
        ) : null}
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
  received: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  receiptText: { gap: 7 },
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
  mark: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: identityColors.progressGold,
    backgroundColor: identityColors.amberPanel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { gap: 10, padding: 10, borderRadius: 15, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  rows: { gap: 13 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
});
