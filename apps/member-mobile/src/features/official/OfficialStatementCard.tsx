import type { OfficialStatement } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, monoFontFamily, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Card, Label, Pill } from '@/features/identity/parts';

import { OfficialStatusTag } from './OfficialStatusTag';

/** One statement in M47: its label, date, title, a line of the text and its check code; opens its history. */
export function OfficialStatementCard({ statement }: { statement: OfficialStatement }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const latest = statement.latest;
  const title = localized(latest.titleEn, latest.titleTa);
  const publisher = t('m.official.publishedBy', { name: localized(latest.publisherNameEn, latest.publisherNameTa) });
  const label = !statement.signed
    ? t('m.official.notVerifiedLabel')
    : statement.state === 'withdrawn'
      ? t('m.official.withdrawnLabel')
      : t('m.official.officialLabel');
  const corrected = statement.revisionCount > 1;
  const corrections = corrected ? t('m.official.corrections', { count: statement.revisionCount - 1 }) : null;
  const correctionReason = latest.correctionReasonEn ? localized(latest.correctionReasonEn, latest.correctionReasonTa ?? '') : null;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/official/updates/[id]', params: { id: statement.id } })}
      accessibilityRole="button"
      accessibilityLabel={[label, title, publisher, formatDate(statement.lastPublishedAt, language), corrections].filter(Boolean).join('. ')}
      accessibilityHint={t('m.official.opensStatement')}
      style={({ pressed }) => pressed && styles.pressed}>
      <Card style={styles.card}>
        <View style={styles.top}>
          <View style={styles.tags}>
            <OfficialStatusTag state={statement.state} signed={statement.signed} />
            {corrected ? <Pill tone="amber" label={t('m.official.correction')} /> : null}
          </View>
          <Label size={13} color={colors.textMuted}>
            {formatDate(statement.lastPublishedAt, language)}
          </Label>
        </View>
        <Label size={15} weight={700}>
          {title}
        </Label>
        <Label size={13} color={colors.textSecondary} style={styles.body}>
          {correctionReason ?? localized(latest.bodyEn, latest.bodyTa)}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {publisher}
        </Label>
        <Label size={13} color={colors.textMuted} style={styles.mono}>
          {t('m.official.referenceCode', { code: statement.checkCode })}
        </Label>
      </Card>
    </Pressable>
  );
}

const styles = figmaStyles({
  card: { paddingHorizontal: 18, paddingVertical: 16, gap: 8 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flexShrink: 1 },
  body: { maxHeight: 54, overflow: 'hidden' },
  mono: { fontFamily: monoFontFamily },
  pressed: { opacity: 0.85 },
});
