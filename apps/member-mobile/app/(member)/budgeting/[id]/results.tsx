import type { BudgetResultRow, BudgetResults } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { ConsultationNotice } from '@/features/budgeting/ConsultationNotice';
import { turnoutPercent } from '@/features/budgeting/labels';
import { Card, Divider, IconTile, Label, Panel, Pill, PlainButton } from '@/features/identity/parts';
import { rupees } from '@/features/proposals/labels';
import { api } from '@/lib/api';
import { problemsOf } from '@/lib/errors';

/**
 * M27 Results: the certified totals only (FR-PBG-007), each project with Funded or Not funded and a
 * bar for its votes. No one's vote is ever shown, and with fewer than 10 ballots not even the
 * per-project counts. Until two people certify, a calm "not certified yet". "Check my receipt"
 * returns to the cycle, where the receipt check is; each project opens its spending and completion.
 */
export default function BudgetResultsScreen() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const { id } = useLocalSearchParams<{ id: string }>();
  const results = useApiQuery(() => api().getBudgetResults(id), [id]);
  useReloadOnFocus(results.reload);
  const notCertified = results.data === undefined && problemsOf(results.error).includes('results_not_certified');
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/budgeting/[id]', params: { id } }));
  const cycle = results.data?.cycle;
  return (
    <StepScreen
      title={t('m.budgeting.resultsTitle')}
      subtitle={cycle ? localized(cycle.titleEn, cycle.titleTa) : undefined}
      steps={0}
      current={0}
      panelTop={58}
      gap={16}
      onBack={back}
      onRefresh={results.reload}
      refreshing={results.loading && results.data !== undefined}
      footer={<PlainButton label={t('m.budgeting.checkMyReceipt')} icon="shield-checkmark-outline" onPress={() => router.push({ pathname: '/budgeting/[id]', params: { id } })} />}>
      {notCertified ? (
        <Panel tone="info">{`${t('m.budgeting.notCertifiedTitle')}\n${t('m.budgeting.notCertifiedBody')}`}</Panel>
      ) : (
        <FeatureQueryView feature="budgeting" query={results}>
          {(data) => <ResultsBody results={data} />}
        </FeatureQueryView>
      )}
    </StepScreen>
  );
}

function ResultsBody({ results }: { results: BudgetResults }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const percent = turnoutPercent(results.ballots, results.eligibleCount);
  const lastCertified = results.certifications[results.certifications.length - 1];
  const most = Math.max(1, ...results.rows.map((row) => row.votes ?? 0));
  const facts: [string, string][] = [[t('m.budgeting.ballotsCounted'), String(results.ballots)]];
  if (percent !== null && results.eligibleCount) facts.push([t('m.budgeting.turnout'), t('m.budgeting.turnoutValue', { percent, eligible: results.eligibleCount })]);
  facts.push([t('m.budgeting.allocated'), t('m.budgeting.allocatedTotal', { allocated: rupees(results.allocatedTotal, language), budget: rupees(results.budget, language) })]);

  return (
    <>
      <View style={styles.certified}>
        <IconTile icon="shield-checkmark-outline" background={colors.successBackground} color={colors.success} size={26} />
        <Label size={20} weight={700} header>
          {t('m.budgeting.certifiedTotals')}
        </Label>
        {lastCertified ? (
          <Label size={13} color={colors.textMuted}>
            {t('m.budgeting.certifiedOn', { date: formatDate(lastCertified.certifiedAt, language) })}
          </Label>
        ) : null}
      </View>
      {!results.countsShown ? <Panel tone="info">{t('m.budgeting.countsHidden')}</Panel> : null}
      {results.rows.map((row) => (
        <ResultCard key={row.project.id} row={row} most={most} />
      ))}
      <Card style={styles.facts}>
        {facts.map(([label, value], index) => (
          <Fragment key={label}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.fact}>
              <Label size={14} color={colors.textMuted} style={styles.flex}>
                {label}
              </Label>
              <Label size={14} weight={700}>
                {value}
              </Label>
            </View>
          </Fragment>
        ))}
      </Card>
      <ConsultationNotice />
    </>
  );
}

function ResultCard({ row, most }: { row: BudgetResultRow; most: number }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const title = localized(row.project.titleEn, row.project.titleTa);
  const funded = row.funded ? t('m.budgeting.funded') : t('m.budgeting.notFunded');
  const votes = row.votes === null || row.votes === undefined ? null : row.votes;
  const lines = [votes !== null ? t('m.budgeting.votesCount', { count: votes }) : null, `${t('m.budgeting.cost')}: ${rupees(row.project.estimatedCost, language)}`];
  if (row.allocated) lines.push(`${t('m.budgeting.spent')}: ${rupees(row.spent, language)}`);
  if (row.completedOn) lines.push(t('m.budgeting.completedOn', { date: formatDate(row.completedOn, language) }));
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/budgeting/projects/[id]', params: { id: row.project.id } })}
      accessibilityRole="button"
      accessibilityLabel={[t('m.budgeting.rank', { rank: row.rank }), title, funded, ...lines].filter(Boolean).join('. ')}
      accessibilityHint={t('m.budgeting.opensProject')}
      style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
      <View style={styles.resultTop}>
        <Label size={14} weight={700} color={identityColors.black} style={styles.flex}>
          {title}
        </Label>
        <Pill tone={row.funded ? 'green' : 'grey'} label={funded} />
      </View>
      {votes !== null ? (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round((votes / most) * 100)}%`, backgroundColor: row.funded ? colors.success : colors.primary }]} />
        </View>
      ) : null}
      <Label size={12} color={colors.textMuted}>
        {lines.filter(Boolean).join(' · ')}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  certified: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.receiptEdge,
    backgroundColor: identityColors.receiptPanel,
  },
  result: { gap: 10, paddingHorizontal: 10, paddingVertical: 14, borderRadius: 10, backgroundColor: colors.card },
  resultTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { height: 7, borderRadius: 4, backgroundColor: identityColors.captionGrey, overflow: 'hidden' },
  fill: { height: 7, borderRadius: 4 },
  facts: { paddingHorizontal: 10, paddingVertical: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
});
