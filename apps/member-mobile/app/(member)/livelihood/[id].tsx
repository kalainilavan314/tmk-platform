import type { GuideEntry } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment } from 'react';
import { Linking, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, monoFontFamily, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, Panel, Pill, RedButton } from '@/features/identity/parts';
import { CategoryTile } from '@/features/livelihood/GuideEntryCard';
import { closingSoon } from '@/features/livelihood/labels';
import { ReportOutdated } from '@/features/livelihood/ReportOutdated';
import { api } from '@/lib/api';

/**
 * M40 Guide entry detail: what is offered and by whom, the source link, when the provider published
 * it and when the team last checked it, the end date, and the eligibility disclaimer on every entry
 * (FR-LIV-002, 004). Anyone may report the entry as outdated (FR-LIV-006).
 */
export default function GuideEntryScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useApiQuery(() => api().getGuideEntry(id), [id]);
  useReloadOnFocus(entry.reload);
  const sourceUrl = entry.data?.sourceUrl;
  return (
    <StepScreen
      title={t('m.livelihood.entryTitle')}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/livelihood'))}
      footer={sourceUrl ? <RedButton label={t('m.livelihood.officialPage')} icon="open-outline" onPress={() => void Linking.openURL(sourceUrl)} /> : undefined}
      onRefresh={entry.reload}
      refreshing={entry.loading && entry.data !== undefined}>
      <FeatureQueryView feature="livelihood" query={entry}>
        {(data) => <EntryBody entry={data} onReported={entry.reload} />}
      </FeatureQueryView>
    </StepScreen>
  );
}

function EntryBody({ entry, onReported }: { entry: GuideEntry; onReported: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const provider = localized(entry.providerEn, entry.providerTa);
  const closing = closingSoon(entry.expiresOn);
  const facts: [string, string, boolean?][] = [
    [t('m.livelihood.provider'), provider],
    ...(entry.contact ? [[t('m.livelihood.contact'), entry.contact] as [string, string]] : []),
    [t('m.livelihood.publishedOn'), formatDate(entry.publishedOn, language)],
    [t('m.livelihood.endDate'), entry.expiresOn ? formatDate(entry.expiresOn, language) : t('m.livelihood.noEndDate')],
    [t('m.livelihood.reference'), entry.entryRef, true],
  ];

  return (
    <>
      <View style={styles.pills}>
        <Pill tone={closing ? 'amber' : 'green'} label={closing ? t('m.livelihood.closing') : t('m.livelihood.open')} />
      </View>
      <View style={styles.titleRow}>
        <CategoryTile category={entry.category} />
        <View style={styles.flex}>
          <Label size={13} color={colors.textMuted}>
            {t(`m.livelihood.category_${entry.category}`)}
          </Label>
          <Label size={22} weight={700} header>
            {localized(entry.titleEn, entry.titleTa)}
          </Label>
        </View>
      </View>
      <Label size={13} color={colors.textMuted}>
        {`${provider} · ${t('m.livelihood.lastChecked', { date: formatDate(entry.verifiedOn, language) })}`}
      </Label>
      <Label size={15} color={colors.textSecondary}>
        {localized(entry.summaryEn, entry.summaryTa)}
      </Label>

      <Card style={styles.card}>
        <Label size={15} weight={700} header>
          {t('m.livelihood.details')}
        </Label>
        <Label size={15} color={colors.textSecondary}>
          {localized(entry.bodyEn, entry.bodyTa)}
        </Label>
      </Card>

      {/* FR-LIV-004: the same words on every entry; the guide never says who qualifies. */}
      <Panel tone="amber">{`${t('m.livelihood.checkEligibility')}. ${localized(entry.disclaimerEn, entry.disclaimerTa)}`}</Panel>

      <Card style={styles.facts}>
        {facts.map(([label, value, mono], index) => (
          <Fragment key={label}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.fact}>
              <Label size={13} color={colors.textMuted}>
                {label}
              </Label>
              <Label size={15} weight={600} style={mono ? styles.mono : undefined}>
                {value}
              </Label>
            </View>
          </Fragment>
        ))}
      </Card>

      <ReportOutdated entryId={entry.id} openReport={entry.myOpenReport ?? null} onReported={onReported} />
    </>
  );
}

const styles = figmaStyles({
  pills: { flexDirection: 'row' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  card: { paddingHorizontal: 18, paddingVertical: 16, gap: 10 },
  facts: { paddingHorizontal: 12, paddingVertical: 4 },
  fact: { gap: 2, paddingVertical: 10 },
  mono: { fontFamily: monoFontFamily },
});
