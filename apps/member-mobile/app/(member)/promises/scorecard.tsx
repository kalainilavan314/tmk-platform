import type { AreaScorecard } from '@my-people/api-client';
import { areaName } from '@my-people/i18n/staff-terms';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useApiQuery, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, Panel, Pill } from '@/features/identity/parts';
import { FigmaSelect } from '@/features/profile/parts';
import { isRate, readFigures, type Metric, type MetricKey } from '@/features/scorecards/figures';
import { api } from '@/lib/api';

/** M20's four tiles, then the other four figures as rows with bars. */
const TILES: readonly MetricKey[] = ['resolution_rate', 'average_processing_days', 'on_time_rate', 'currently_delayed'];
const ROWS: readonly MetricKey[] = ['accepted', 'closed_with_evidence', 'member_confirmed_rate', 'reopen_rate'];

/**
 * M20 Area scorecard: one of the member's areas (GN division, DS division or district) and one of its
 * last four published quarters. Every figure shows its numerator, denominator and quarter
 * (FR-ACS-002). Under 10 accepted cases an area shows "Insufficient data", never figures that could
 * single anyone out; no person is named (FR-ACS-001 to 004). Figma's promises-kept and public-meetings
 * tiles, the by-topic bars and Download report are not built: scorecards do not carry those.
 */
export default function ScorecardScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const scorecards = useApiQuery(() => api().getMyScorecards());
  const [areaKey, setAreaKey] = useState<string | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));
  const nameOf = (area: AreaScorecard) => (area.nameEn ? localized(area.nameEn, area.nameTa ?? '') : areaName(area.areaKey, undefined, language));
  const areas = scorecards.data?.areas ?? [];
  // The DS division first, as Figma shows it, while the member has not picked another.
  const area = areas.find((item) => item.areaKey === areaKey) ?? areas.find((item) => item.areaKey.startsWith('ds:')) ?? areas[0];

  return (
    <StepScreen
      title={t('m.scorecards.title')}
      subtitle={area ? nameOf(area) : undefined}
      steps={0}
      current={0}
      panelTop={45}
      gap={14}
      onBack={back}
      onRefresh={scorecards.reload}
      refreshing={scorecards.loading && scorecards.data !== undefined}>
      <FeatureQueryView feature="scorecards" query={scorecards}>
        {(data) =>
          area ? (
            <>
              {data.areas.length > 1 ? (
                <FigmaSelect
                  label={t('m.scorecards.areaLabel')}
                  selected={area.areaKey}
                  onSelect={setAreaKey}
                  options={data.areas.map((item) => ({
                    key: item.areaKey,
                    label: `${nameOf(item)} · ${t(`m.scorecards.level_${item.areaKey.split(':')[0]}`, { defaultValue: '' })}`,
                  }))}
                />
              ) : null}
              <AreaFigures key={area.areaKey} area={area} />
              <Panel tone="grey" icon="shield-checkmark-outline">
                {t('m.scorecards.reviewedNote')}
              </Panel>
              <Label size={12} color={colors.textMuted}>
                {t('m.scorecards.slaVersion', { version: data.slaVersion })}
              </Label>
            </>
          ) : (
            <Panel tone="info">{t('m.scorecards.noArea')}</Panel>
          )
        }
      </FeatureQueryView>
    </StepScreen>
  );
}

function AreaFigures({ area }: { area: AreaScorecard }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const periods = [...area.periods].sort((a, b) => b.period.localeCompare(a.period)).slice(0, 4);
  const [chosen, setChosen] = useState(periods[0]?.period ?? '');
  const period = periods.find((item) => item.period === chosen) ?? periods[0];
  if (!period) return <Panel tone="info">{t('m.scorecards.noPeriods')}</Panel>;
  const figures = readFigures(period.figures);
  const note = period.noteEn ? localized(period.noteEn, period.noteTa ?? '') : null;

  return (
    <>
      <FigmaSelect
        label={t('m.scorecards.periodLabel')}
        selected={period.period}
        onSelect={setChosen}
        options={periods.map((item) => ({ key: item.period, label: t('m.scorecards.period', { period: item.period }) }))}
      />
      {period.publishedAt ? (
        <Label size={12} color={colors.textMuted}>
          {t('m.scorecards.publishedOn', { date: formatDate(period.publishedAt, language), version: period.version })}
        </Label>
      ) : null}
      {figures.insufficient ? (
        <Card style={styles.card}>
          <Pill tone="grey" label={t('m.scorecards.insufficient')} />
          <Label size={14} color={colors.textMuted}>
            {t('m.scorecards.insufficientBody')}
          </Label>
        </Card>
      ) : (
        <>
          <View style={styles.tiles}>
            {TILES.map((metric) => {
              const figure = figures.metrics[metric];
              return figure ? <Tile key={metric} metric={metric} figure={figure} period={period.period} /> : null;
            })}
          </View>
          <Card style={styles.card}>
            <Label size={14} weight={700}>
              {t('m.scorecards.moreFigures')}
            </Label>
            {ROWS.map((metric, index) => {
              const figure = figures.metrics[metric];
              return figure ? (
                <Fragment key={metric}>
                  {index > 0 ? <Divider /> : null}
                  <BarRow metric={metric} figure={figure} period={period.period} />
                </Fragment>
              ) : null;
            })}
          </Card>
        </>
      )}
      {note ? <Panel tone="info">{`${t('m.scorecards.context')}: ${note}`}</Panel> : null}
    </>
  );
}

/** A figure's value in words: "68%", "11 days" or a count. */
function useFigureWords(metric: MetricKey, figure: Metric, period: string) {
  const { t } = useTranslation();
  const label = t(`m.scorecards.metric_${metric}`);
  let value = String(figure.value);
  if (figure.value === null) value = t('m.scorecards.noValue');
  else if (isRate(metric)) value = t('m.scorecards.percent', { value: figure.value });
  else if (metric === 'average_processing_days') value = t('m.scorecards.days', { value: figure.value });
  let parts = t('m.scorecards.countOfCases');
  if (figure.numerator !== null && figure.denominator !== null) parts = t('m.scorecards.fraction', { numerator: figure.numerator, denominator: figure.denominator });
  else if (figure.denominator !== null) parts = t('m.scorecards.basedOn', { cases: figure.denominator });
  return { label, value, how: t('m.scorecards.partsAndPeriod', { parts, period }) };
}

/** One of M20's 2×2 tiles: the figure large, what it is, and how it was worked out. */
function Tile({ metric, figure, period }: { metric: MetricKey; figure: Metric; period: string }) {
  const { label, value, how } = useFigureWords(metric, figure, period);
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}. ${how}`}>
      <Label size={20} weight={700} color={identityColors.black}>
        {value}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {label}
      </Label>
      <Label size={11} color={colors.textMuted}>
        {how}
      </Label>
    </View>
  );
}

/** A row under "More figures": its name and value, a bar for a rate, and how it was worked out. */
function BarRow({ metric, figure, period }: { metric: MetricKey; figure: Metric; period: string }) {
  const { label, value, how } = useFigureWords(metric, figure, period);
  const share = isRate(metric) && figure.value !== null ? Math.max(0, Math.min(100, figure.value)) : null;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}. ${how}`}>
      <View style={styles.rowTop}>
        <Label size={13} color={colors.textMuted} style={styles.flex}>
          {label}
        </Label>
        <Label size={13} weight={700}>
          {value}
        </Label>
      </View>
      {share !== null ? (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${share}%` }]} />
        </View>
      ) : null}
      <Label size={11} color={colors.textMuted}>
        {how}
      </Label>
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  card: { gap: 10, paddingHorizontal: 10, paddingVertical: 12 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 11 },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 72,
    gap: 2,
    justifyContent: 'center',
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.chipEdge,
    backgroundColor: colors.card,
  },
  row: { gap: 6, paddingVertical: 4 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { height: 7, borderRadius: 4, backgroundColor: identityColors.captionGrey, overflow: 'hidden' },
  fill: { height: 7, borderRadius: 4, backgroundColor: colors.success },
});
