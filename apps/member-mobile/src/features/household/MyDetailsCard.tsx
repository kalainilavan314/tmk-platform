import type { HouseholdMember } from '@my-people/api-client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiAction } from '@my-people/mobile-ui';

import { AGE_BANDS, OCCUPATIONS, type AgeBand, type Occupation } from '@/features/household/labels';
import { Card, Label, RedButton } from '@/features/identity/parts';
import { FigmaSelect } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** "Not given" is the empty choice, so either detail can be cleared. */
const NONE = 'none';

/**
 * M10 "Correct a detail" / OD-30: an adult's own age band and occupation category. Only the adult sets
 * them; both are optional and can be cleared.
 */
export function MyDetailsCard({ me, onSaved }: { me: HouseholdMember; onSaved: () => void }) {
  const { t } = useTranslation();
  const [ageBand, setAgeBand] = useState<AgeBand | typeof NONE>(me.ageBand ?? NONE);
  const [occupation, setOccupation] = useState<Occupation | typeof NONE>(me.occupationCategory ?? NONE);
  const [saved, setSaved] = useState(false);

  const save = useApiAction(async () => {
    setSaved(false);
    await api().updateMyHouseholdDetails({
      ageBand: ageBand === NONE ? null : ageBand,
      occupationCategory: occupation === NONE ? null : occupation,
    });
    setSaved(true);
    onSaved();
  });
  const none = { key: NONE, label: t('m.household.notGiven') } as const;

  return (
    <Card style={styles.card}>
      <Label size={15} weight={700} header>
        {t('m.household.myDetails')}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {t('m.household.myDetailsIntro')}
      </Label>
      <FigmaSelect<AgeBand | typeof NONE>
        label={t('m.household.ageBand')}
        selected={ageBand}
        onSelect={(next) => {
          setSaved(false);
          setAgeBand(next);
        }}
        options={[none, ...AGE_BANDS.map((key) => ({ key, label: t(`m.household.ageBands.${key}`) }))]}
      />
      <FigmaSelect<Occupation | typeof NONE>
        label={t('m.household.occupation')}
        selected={occupation}
        onSelect={(next) => {
          setSaved(false);
          setOccupation(next);
        }}
        options={[none, ...OCCUPATIONS.map((key) => ({ key, label: t(`m.household.occupations.${key}`) }))]}
      />
      {save.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, save.error)}
        </Label>
      ) : null}
      {saved ? (
        <Label size={13} weight={500} color={colors.successText}>
          {t('m.household.detailsSaved')}
        </Label>
      ) : null}
      <RedButton label={t('m.household.saveDetails')} busy={save.busy} busyLabel={t('m.common.saving')} onPress={() => void save.run()} />
    </Card>
  );
}

const styles = figmaStyles({
  card: { gap: 12, paddingHorizontal: 12, paddingVertical: 14 },
});
