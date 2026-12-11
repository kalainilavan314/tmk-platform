import type { CommitteeCard as Card } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { IconTile, Label, Pill } from '@/features/identity/parts';

import { STATE_PILL, wingIcon } from './labels';

/**
 * One committee in M31: the wing tile (red once the member belongs, grey otherwise), the name, the wing
 * and the member's role, its size, and a pill while a request waits; it opens M32.
 */
export function CommitteeCard({ committee }: { committee: Card }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const name = localized(committee.nameEn, committee.nameTa);
  const wing = committee.wingNameEn ? localized(committee.wingNameEn, committee.wingNameTa ?? '') : t(`m.committees.wing_${committee.wingType}`);
  const membership = committee.myMembership;
  const approved = membership?.state === 'approved';
  const role = approved && membership?.role ? t(`m.committees.role_${membership.role}`) : null;
  const waiting = membership && !approved ? t(`m.committees.state_${membership.state}`) : null;
  const line = [wing, role].filter(Boolean).join(' · ');
  const under = waiting && membership ? t('m.committees.requestSent', { date: formatDate(membership.appliedAt, language) }) : t('m.committees.members', { count: committee.members });
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/committees/[id]', params: { id: committee.id } })}
      accessibilityRole="button"
      accessibilityLabel={[name, line, under, waiting].filter(Boolean).join('. ')}
      accessibilityHint={t('m.committees.opensCommittee')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.row}>
        <IconTile
          icon={waiting ? 'time-outline' : wingIcon(committee.wingType)}
          background={approved ? colors.primary : identityColors.tagGrey}
          color={approved ? colors.onPrimary : identityColors.black}
        />
        <View style={styles.text}>
          <Label size={15} weight={700}>
            {name}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {waiting ? under : line}
          </Label>
        </View>
        {waiting ? <Pill tone={STATE_PILL[membership?.state ?? 'applied']} label={waiting} /> : null}
      </View>
      {!waiting ? (
        <Label size={13} color={colors.textMuted}>
          {under}
        </Label>
      ) : null}
    </Pressable>
  );
}

const styles = figmaStyles({
  card: { gap: 10, paddingHorizontal: 10, paddingVertical: 12, borderRadius: 15, borderWidth: 1, borderColor: identityColors.chipEdge, backgroundColor: colors.card },
  pressed: { opacity: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, minWidth: 0, gap: 2 },
});
