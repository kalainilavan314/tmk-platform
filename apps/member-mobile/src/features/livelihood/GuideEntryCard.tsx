import Ionicons from '@expo/vector-icons/Ionicons';
import type { GuideCategory, GuideEntrySummary } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, px, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Card, Divider, IconTile, Label, Pill } from '@/features/identity/parts';

import { CATEGORY_ICONS, CATEGORY_TILES, closingSoon } from './labels';

/** M39's white card of schemes: one row per entry, with a "Closing" pill when the end date is near. */
export function GuideEntryList({ entries }: { entries: GuideEntrySummary[] }) {
  return (
    <Card style={styles.card}>
      {entries.map((entry, index) => (
        <Fragment key={entry.id}>
          {index > 0 ? <Divider /> : null}
          <GuideEntryRow entry={entry} />
        </Fragment>
      ))}
    </Card>
  );
}

/** One entry in M39: its category tile, title, provider and the date that says how fresh it is. */
function GuideEntryRow({ entry }: { entry: GuideEntrySummary }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const title = localized(entry.titleEn, entry.titleTa);
  const category = t(`m.livelihood.category_${entry.category}`);
  const provider = localized(entry.providerEn, entry.providerTa);
  const checked = t('m.livelihood.checkedOn', { date: formatDate(entry.verifiedOn, language) });
  const closes = entry.expiresOn ? t('m.livelihood.closesOn', { date: formatDate(entry.expiresOn, language) }) : null;
  const closing = closingSoon(entry.expiresOn);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/livelihood/[id]', params: { id: entry.id } })}
      accessibilityRole="link"
      accessibilityLabel={[title, category, provider, checked, closes].filter(Boolean).join('. ')}
      accessibilityHint={t('m.livelihood.opensEntry')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <CategoryTile category={entry.category} />
      <View style={styles.flex}>
        <Label size={15} weight={500} color={identityColors.black}>
          {title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {`${provider} · ${closing && closes ? closes : checked}`}
        </Label>
      </View>
      {closing ? (
        <Pill tone="amber" label={t('m.livelihood.closing')} />
      ) : (
        <Ionicons name="chevron-forward" size={px(20)} color={colors.textSecondary} accessible={false} />
      )}
    </Pressable>
  );
}

export function CategoryTile({ category, size }: { category: GuideCategory; size?: number }) {
  const tile = CATEGORY_TILES[category];
  return <IconTile icon={CATEGORY_ICONS[category]} background={tile.background} color={tile.color} size={size} />;
}

const styles = figmaStyles({
  card: { paddingHorizontal: 10, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
});
