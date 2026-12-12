import Ionicons from '@expo/vector-icons/Ionicons';
import type { RepresentativeSummary } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDateTime, px, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { useAreaName } from '@/features/area/useAreaName';
import { Card, Divider, Label, Pill, PlainButton, RedButton } from '@/features/identity/parts';

/** The first letters of up to two words of a name, for M41's gold circles. */
export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

/** M41's gold circle with a person's initials; large on the first card, small in the list. */
export function InitialsMark({ name, large = false }: { name: string; large?: boolean }) {
  return (
    <View style={[styles.mark, large && styles.markLarge]} accessible={false}>
      <Label size={large ? 22 : 13} weight={700} color={identityColors.amberText}>
        {initialsOf(name)}
      </Label>
    </View>
  );
}

const openProfile = (id: string) => router.push({ pathname: '/representatives/[id]', params: { id } });
const openBooking = (id: string) => router.push({ pathname: '/representatives/book', params: { representativeId: id } });

/** M41's first card: the representative closest to the member, with office hours, the next free time and two buttons. */
export function RepresentativeCard({ representative }: { representative: RepresentativeSummary }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const area = useAreaName(representative.areaKey) ?? representative.areaKey;
  const name = localized(representative.displayNameEn, representative.displayNameTa);
  const facts: [string, string][] = [
    [t('m.representatives.officeHours'), localized(representative.officeHoursEn, representative.officeHoursTa)],
    [
      t('m.representatives.nextFreeLabel'),
      representative.nextOpenSlot ? formatDateTime(representative.nextOpenSlot, language) : t('m.representatives.noSlots'),
    ],
  ];
  return (
    <View style={styles.featured}>
      <View style={styles.head}>
        <InitialsMark name={name} large />
        <View style={styles.flex}>
          <Label size={18} weight={700} header>
            {name}
          </Label>
          <Label size={13}>{`${localized(representative.roleEn, representative.roleTa)} · ${area}`}</Label>
          {representative.coversMyArea ? (
            <View style={styles.pill}>
              <Pill tone="green" tick label={t('m.representatives.coversYou')} />
            </View>
          ) : null}
        </View>
      </View>
      {facts.map(([label, value]) => (
        <Fragment key={label}>
          <Divider />
          <View style={styles.fact}>
            <Label size={15} color={colors.textMuted}>
              {label}
            </Label>
            <Label size={15} weight={700} align="right" style={styles.flex}>
              {value}
            </Label>
          </View>
        </Fragment>
      ))}
      <View style={styles.buttons}>
        <View style={styles.flex}>
          <PlainButton label={t('m.representatives.profile')} color={colors.text} onPress={() => openProfile(representative.id)} />
        </View>
        <View style={styles.flex}>
          <RedButton label={t('m.representatives.bookTitle')} onPress={() => openBooking(representative.id)} />
        </View>
      </View>
    </View>
  );
}

/** M41's white card listing the other representatives, each opening their profile. */
export function RepresentativeList({ representatives }: { representatives: RepresentativeSummary[] }) {
  return (
    <Card style={styles.list}>
      {representatives.map((representative, index) => (
        <Fragment key={representative.id}>
          {index > 0 ? <Divider /> : null}
          <RepresentativeRow representative={representative} />
        </Fragment>
      ))}
    </Card>
  );
}

function RepresentativeRow({ representative }: { representative: RepresentativeSummary }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const area = useAreaName(representative.areaKey) ?? representative.areaKey;
  const name = localized(representative.displayNameEn, representative.displayNameTa);
  const role = localized(representative.roleEn, representative.roleTa);
  return (
    <Pressable
      onPress={() => openProfile(representative.id)}
      accessibilityRole="link"
      accessibilityLabel={[name, role, area, representative.coversMyArea ? t('m.representatives.coversYou') : null].filter(Boolean).join('. ')}
      accessibilityHint={t('m.representatives.opensProfile')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <InitialsMark name={name} />
      <View style={styles.flex}>
        <Label size={15} weight={700}>
          {name}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {`${role} · ${area}`}
        </Label>
      </View>
      <Ionicons name="chevron-forward" size={px(20)} color={colors.textSecondary} accessible={false} />
    </Pressable>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  mark: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: colors.actionGold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: identityColors.amberPanel,
  },
  markLarge: { width: 76, height: 76, borderRadius: 38 },
  featured: {
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    backgroundColor: colors.warningBackground,
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 10,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  pill: { flexDirection: 'row', marginTop: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  buttons: { flexDirection: 'row', gap: 12, marginTop: 4 },
  list: { paddingHorizontal: 10, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  pressed: { opacity: 0.75 },
});
