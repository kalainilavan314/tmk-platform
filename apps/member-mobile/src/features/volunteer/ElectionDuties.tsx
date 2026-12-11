import type { MyRosterShift } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { confirmAction, figmaStyles, formatTime, useApiAction, useLanguage, useLocalized, type Loaded } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { Divider, Label, Pill, PlainButton, RedButton, TickRow, type PillTone } from '@/features/identity/parts';
import { SettingsCard } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage, featureClosed } from '@/lib/errors';

import { whenText } from './labels';

const STATE_PILL: Record<MyRosterShift['state'], PillTone> = {
  offered: 'amber',
  accepted: 'green',
  declined: 'grey',
  cancelled: 'red',
};

/**
 * M30 on H12 My assignments: one row that opens My duty roster when the roster has offered the member
 * any shift. While the election roster is switched off there is nothing to show.
 */
export function ElectionDuties({ query }: { query: Loaded<MyRosterShift[]> }) {
  const { t } = useTranslation();
  if (query.data === undefined && !query.loading && featureClosed(query.error)) return null;
  return (
    <QueryView query={query}>
      {(items) =>
        items.length === 0 ? null : (
          <SettingsCard
            rows={[
              {
                title: t('m.election.dutyRoster'),
                detail: t('m.election.shiftCount', { count: items.length }),
                icon: 'calendar-outline',
                onPress: () => router.push('/volunteer/roster'),
              },
            ]}
          />
        )
      }
    </QueryView>
  );
}

/**
 * One shift as M30 draws it: the state pill, the role, Time / Place / Reference rows, then what the
 * member can do: accept or decline an offer, tick that they are at the site and check in, or check
 * out. Checking in records a time and, if ticked, that they are at the site; never a location, and
 * the app never records how anyone votes. The next shift has the red edge.
 */
export function ShiftCard({ item, reload, next = false }: { item: MyRosterShift; reload: () => void; next?: boolean }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const [atSite, setAtSite] = useState(false);
  const act = useApiAction(async (action: 'accept' | 'decline' | 'check_in' | 'check_out') => {
    if (action === 'decline') {
      const yes = await confirmAction({
        title: t('m.election.declineTitle'),
        message: t('m.election.declineBody'),
        confirmLabel: t('m.election.decline'),
        cancelLabel: t('m.common.cancel'),
        destructive: true,
      });
      if (!yes) return;
    }
    if (action === 'accept' || action === 'decline') await api().answerRosterShift(item.assignmentId, action === 'accept');
    else if (action === 'check_in') await api().checkInRosterShift(item.assignmentId, atSite || undefined);
    else await api().checkOutRosterShift(item.assignmentId);
    reload();
  });
  const { shift } = item;
  const checkedIn = item.checkedInAt !== null;
  const checkedOut = item.checkedOutAt !== null;
  const rows: [string, string][] = [
    [t('m.election.when'), whenText(shift.startsAt, shift.endsAt, language)],
    [t('m.election.site'), localized(shift.siteEn, shift.siteTa)],
    [t('m.election.reference'), shift.periodRef],
  ];
  if (item.checkedInAt) {
    const time = formatTime(item.checkedInAt, language);
    rows.push([t('m.election.checkedIn'), item.siteConfirmed ? t('m.election.checkedInAtSite', { time }) : time]);
  }
  if (item.checkedOutAt) rows.push([t('m.election.checkedOut'), formatTime(item.checkedOutAt, language)]);

  return (
    <View style={styles.wrap}>
      <View style={[styles.card, next && styles.next]}>
        <View style={styles.top}>
          <Pill tone={STATE_PILL[item.state]} label={next ? t('m.election.nextShift') : t(`m.election.state_${item.state}`)} />
        </View>
        <Label size={18} weight={700} color={identityColors.black}>
          {localized(shift.roleEn, shift.roleTa)}
        </Label>
        {rows.map(([label, value], index) => (
          <Fragment key={label}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.row}>
              <Label size={14} color={colors.textMuted}>
                {label}
              </Label>
              <Label size={14} weight={700} style={styles.value}>
                {value}
              </Label>
            </View>
          </Fragment>
        ))}
      </View>
      {act.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, act.error)}
        </Label>
      ) : null}
      {item.state === 'offered' ? (
        <View style={styles.actions}>
          <RedButton label={t('m.election.accept')} icon="checkmark" busy={act.busy} busyLabel={t('m.common.saving')} onPress={() => void act.run('accept')} />
          <PlainButton label={t('m.election.cannotAttend')} color={colors.primary} onPage onPress={() => (act.busy ? undefined : void act.run('decline'))} />
        </View>
      ) : null}
      {item.state === 'accepted' && !checkedIn ? (
        <View style={styles.actions}>
          <TickRow checked={atSite} onChange={setAtSite} label={t('m.election.atSite')} />
          <RedButton label={t('m.election.checkInShift')} icon="location-outline" busy={act.busy} busyLabel={t('m.common.saving')} onPress={() => void act.run('check_in')} />
        </View>
      ) : null}
      {item.state === 'accepted' && checkedIn && !checkedOut ? (
        <PlainButton label={t('m.election.checkOut')} icon="log-out-outline" onPress={() => (act.busy ? undefined : void act.run('check_out'))} />
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  wrap: { gap: 12 },
  card: { gap: 8, paddingHorizontal: 11, paddingVertical: 14, borderRadius: 15, borderWidth: 1, borderColor: identityColors.chipEdge, backgroundColor: colors.card },
  next: { borderColor: colors.primary },
  top: { flexDirection: 'row' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 38 },
  value: { flex: 1, textAlign: 'right' },
  actions: { gap: 10 },
});
