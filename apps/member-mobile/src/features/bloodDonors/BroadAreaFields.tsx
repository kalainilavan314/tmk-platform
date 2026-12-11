import type { Place } from '@my-people/api-client';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { figmaStyles, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { FigmaSelect } from '@/features/profile/parts';
import { api } from '@/lib/api';

export type BroadArea = { district: string | null; ds: string | null };

/** The whole district, as a choice of the DS list. */
const WHOLE = '';

function options(places: Place[] | undefined, language: string) {
  return (places ?? []).map((place) => ({
    key: place.code,
    label: (language === 'ta' ? place.nameTa : place.nameEn) ?? place.nameEn ?? place.code,
  }));
}

/**
 * A broad service area for a blood donor (FR-BLD-001): a district, and a DS division only if the donor
 * wants it narrower. Never a GN division or an address.
 */
export function BroadAreaFields({ value, onChange, error }: { value: BroadArea; onChange: (value: BroadArea) => void; error?: string | null }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const districts = useApiQuery(() => api().listDistricts());
  const divisions = useApiQuery(async () => (value.district ? api().listDsDivisions(value.district) : []), [value.district]);
  return (
    <View style={styles.group}>
      <FigmaSelect
        label={t('m.register.district')}
        placeholder={t('m.register.choose')}
        selected={value.district}
        options={options(districts.data, language)}
        onSelect={(district) => onChange({ district, ds: null })}
        error={districts.error ? t('m.common.loadFailed') : (error ?? null)}
      />
      {value.district ? (
        <FigmaSelect
          label={t('m.bloodDonors.dsOptional')}
          selected={value.ds ?? WHOLE}
          options={[{ key: WHOLE, label: t('m.bloodDonors.wholeDistrict') }, ...options(divisions.data, language)]}
          onSelect={(ds) => onChange({ ...value, ds: ds || null })}
        />
      ) : null}
    </View>
  );
}

const styles = figmaStyles({ group: { gap: 16 } });
