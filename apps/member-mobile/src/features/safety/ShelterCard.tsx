import type { Shelter } from '@my-people/api-client';
import { Linking, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDateTime, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Card, IconTile, Label, Pill, TextAction } from '@/features/identity/parts';

import { SHELTER_PILL } from './labels';

/**
 * A shelter from an authorised source (FR-DIS-006): its status, where it is, who reported it and when.
 * A report older than 12 hours says it may be out of date.
 */
export function ShelterCard({ shelter }: { shelter: Shelter }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const sourceUrl = shelter.sourceUrl;
  const place = localized(shelter.placeEn, shelter.placeTa);
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <IconTile icon="location-outline" background={identityColors.amberPanel} color={identityColors.amberText} />
        <View style={styles.flex}>
          <Label size={15} weight={700}>
            {localized(shelter.nameEn, shelter.nameTa)}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {shelter.capacity ? `${place} · ${t('m.safety.capacity', { count: shelter.capacity })}` : place}
          </Label>
        </View>
        <Pill tone={SHELTER_PILL[shelter.status]} label={t(`m.safety.shelter_${shelter.status}`)} />
      </View>
      {shelter.outOfDate ? <Pill tone="amber" label={t('m.safety.mayBeOutOfDate')} /> : null}
      <Label size={13} color={colors.textMuted}>
        {t('m.safety.reportedBy', {
          source: localized(shelter.sourceNameEn, shelter.sourceNameTa),
          time: formatDateTime(shelter.sourceReportedAt, language),
        })}
      </Label>
      {sourceUrl ? <TextAction label={t('m.safety.openSource')} size={13} onPress={() => void Linking.openURL(sourceUrl)} /> : null}
    </Card>
  );
}

const styles = figmaStyles({
  card: { paddingHorizontal: 10, paddingVertical: 12, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
});
