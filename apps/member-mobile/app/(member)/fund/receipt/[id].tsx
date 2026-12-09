import Ionicons from '@expo/vector-icons/Ionicons';
import type { ContributionDetail, ContributionReceipt } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, type ComponentProps, type ElementRef } from 'react';
import { ScrollView, Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, formatDayMonth, formatShortTime, Notice, useApiAction, useApiQuery, useLanguage, figmaStyles, px } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { saveReceiptPdf, type ReceiptText } from '@/features/fund/saveReceiptPdf';
import { Divider, Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

type Loaded = { contribution: ContributionDetail; receipt: ContributionReceipt | null };
type Stage = 'pending' | 'correction' | 'verified' | 'rejected' | 'refunded';

function stageOf(status: string): Stage {
  if (status === 'VERIFIED') return 'verified';
  if (status === 'NEEDS_CORRECTION') return 'correction';
  if (status === 'REJECTED') return 'rejected';
  if (status === 'REFUNDED') return 'refunded';
  return 'pending';
}

const MARK: Record<Stage, ComponentProps<typeof Ionicons>['name']> = {
  pending: 'time-outline',
  correction: 'alert-outline',
  verified: 'checkmark',
  rejected: 'close',
  refunded: 'return-up-back-outline',
};

/**
 * H18 Contribution receipt, exactly as Figma draws it: the mark, "Slip received", the state pill,
 * the gold receipt number ("This is not yet a confirmation of payment" until finance verifies it),
 * the details, what finance does next, then Save PDF, Share and Done. Once verified, the number is
 * the official receipt (FR-FUND-008).
 */
export default function ContributionReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useApiQuery<Loaded>(async () => {
    const contribution = await api().getMyContribution(id);
    let receipt: ContributionReceipt | null = null;
    if (contribution.status === 'VERIFIED') receipt = await api().getMyContributionReceipt(id).catch(() => null);
    return { contribution, receipt };
  }, [id]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.page}>
      <QueryView query={query}>{(data) => <Receipt {...data} />}</QueryView>
    </SafeAreaView>
  );
}

function Receipt({ contribution, receipt }: Loaded) {
  const { t } = useTranslation();
  const language = useLanguage();
  const view = useRef<ElementRef<typeof View>>(null);
  const stage = stageOf(contribution.status);
  const number = receipt?.receiptCode ?? contribution.contributionRef;
  const amount = `LKR ${(contribution.amountMinor / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const submitted = `${formatDayMonth(contribution.createdAt, language)}, ${formatShortTime(contribution.createdAt, language)}`;
  const rows = [
    { label: t('m.fund.amount'), value: amount },
    { label: t('m.fund.purpose'), value: t('m.fund.purposeGeneral') },
    { label: t('m.fund.bankReference'), value: contribution.bankReference ?? t('m.fund.notGiven') },
    { label: t('m.fund.submitted'), value: submitted },
  ];
  const text: ReceiptText = {
    title: t(`m.fund.receiptTitle_${stage}`),
    status: t(`m.fund.receiptStatus_${stage}`),
    numberLabel: t('m.fund.receiptNumber'),
    number,
    numberNote: t(stage === 'verified' ? 'm.fund.officialReceiptNote' : 'm.fund.notConfirmation'),
    rows,
    note: t(`m.fund.receiptNext_${stage}`),
  };

  const pdf = useApiAction(() => saveReceiptPdf(view, text, `TMK-${number}.pdf`, t('m.fund.savePdf')));
  const share = async () => {
    await Share.share({ message: receipt?.sharePayload ?? t('m.fund.shareSlip', { number, amount, date: submitted }) });
  };
  const done = () => router.replace('/hub');

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <View ref={view} collapsable={false} style={styles.column}>
          <View style={styles.top}>
            <View style={styles.mark} accessible={false}>
              <Ionicons name={MARK[stage]} size={px(44)} color={homeColors.shortcutAmberIcon} />
            </View>
            <Label size={26} weight={700} color={identityColors.black} align="center" header>
              {text.title}
            </Label>
          </View>
          <View style={styles.middle}>
            <View style={[styles.pill, stage === 'verified' ? styles.pillGreen : stage === 'rejected' ? styles.pillRed : styles.pillAmber]}>
              <Label size={13} weight={700} color={stage === 'verified' ? homeColors.shortcutGreenIcon : stage === 'rejected' ? colors.primary : homeColors.shortcutAmberIcon}>
                {text.status}
              </Label>
            </View>
            <View style={styles.receipt} accessible accessibilityLabel={`${text.numberLabel} ${number}. ${text.numberNote}`}>
              <Label size={11} weight={500} color={colors.textMuted} align="center">
                {text.numberLabel}
              </Label>
              <Label size={18} weight={600} color={colors.text} align="center">
                {number}
              </Label>
              <Label size={11} weight={500} color={colors.textMuted} align="center">
                {text.numberNote}
              </Label>
            </View>
          </View>
          <View style={styles.details}>
            {rows.map((row, index) => (
              <View key={row.label} style={styles.detailBlock}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.detailRow} accessible accessibilityLabel={`${row.label}: ${row.value}`}>
                  <Label size={15} color={colors.textMuted}>
                    {row.label}
                  </Label>
                  <Label size={13} weight={700} color={identityColors.black} align="right" style={styles.value}>
                    {row.value}
                  </Label>
                </View>
              </View>
            ))}
          </View>
          <Label size={13} color={colors.textMuted} align="center" style={styles.note}>
            {text.note}
          </Label>
        </View>
        {pdf.error ? <Notice tone="error">{t('m.fund.pdfFailed')}</Notice> : null}
      </ScrollView>
      <View style={styles.footer}>
        <View style={styles.pair}>
          <View style={styles.half}>
            <Button label={t('m.fund.savePdf')} icon="download-outline" variant="secondary" busy={pdf.busy} onPress={() => void pdf.run()} />
          </View>
          <View style={styles.half}>
            <Button label={t('m.fund.share')} icon="share-social-outline" variant="secondary" onPress={() => void share()} />
          </View>
        </View>
        <Button label={t('m.fund.done')} onPress={done} />
      </View>
    </>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  content: { flexGrow: 1, paddingTop: 72, paddingBottom: 24, paddingHorizontal: 30 },
  column: { width: '100%', maxWidth: 382, alignSelf: 'center', backgroundColor: colors.page },
  // Figma 93:263: the 91 px mark, the title 20 under it; the pill 35 lower, the receipt 27 under the pill.
  top: { alignItems: 'center', gap: 20 },
  mark: {
    width: 91,
    height: 89,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: identityColors.receiptEdge,
    backgroundColor: identityColors.amberPanel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: { marginTop: 35, gap: 27 },
  pill: { alignSelf: 'flex-start', height: 24, paddingHorizontal: 8, borderRadius: 10, justifyContent: 'center' },
  pillAmber: { backgroundColor: homeColors.shortcutAmber },
  pillGreen: { backgroundColor: homeColors.shortcutGreen },
  pillRed: { backgroundColor: colors.primaryContainer },
  receipt: {
    minHeight: 101,
    gap: 6,
    justifyContent: 'center',
    padding: 11,
    borderRadius: 15,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: identityColors.receiptEdge,
    backgroundColor: identityColors.receiptPanel,
  },
  // Figma 93:240: 26 under the receipt; rows 50 apart with a line between.
  details: {
    marginTop: 26,
    gap: 13,
    paddingTop: 20,
    paddingBottom: 14,
    paddingHorizontal: 11,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.cardEdgeStrong,
    backgroundColor: colors.card,
  },
  detailBlock: { gap: 13 },
  detailRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 24 },
  value: { flexShrink: 1 },
  note: { marginTop: 13 },
  footer: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 13, paddingHorizontal: 29, paddingTop: 22, paddingBottom: 18, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  pair: { flexDirection: 'row', gap: 18 },
  half: { flex: 1 },
});
