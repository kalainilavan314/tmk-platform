import Ionicons from '@expo/vector-icons/Ionicons';
import type { MyReferrals } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { formatDayMonth, Notice, useApiAction, useApiQuery, useLanguage, useReloadOnFocus, figmaStyles, px } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Divider, Label } from '@/features/identity/parts';
import { shareText } from '@/features/referrals/copyOrShare';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type Filter = 'all' | 'pending' | 'verified';
type Invitation = MyReferrals['invitations'][number];

// A link shared a week ago that nobody used may be sent again.
const SEND_AGAIN_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * H20 My referrals, in Figma's layout: the Invited / Joined / Verified figures, All / Pending /
 * Verified, each invitation with its state, and the privacy line. Rows keep the neutral label
 * "Invitation 01" and never say who joined (OD-24, kept by the owner on 9 Dec 2026). Invitations earn
 * no rewards, rank or permissions (FR-REF-006).
 */
export default function MyReferralsScreen() {
  const { t } = useTranslation();
  const referrals = useApiQuery(() => api().getMyReferrals());
  useReloadOnFocus(referrals.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));

  return (
    <StepScreen
      title={t('m.referrals.myReferrals')}
      steps={0}
      current={0}
      panelTop={63}
      gap={32}
      onBack={back}
      action={
        <Pressable
          onPress={() => router.push('/referrals/invite')}
          accessibilityRole="button"
          accessibilityLabel={t('m.referrals.inviteSomeone')}
          hitSlop={4}
          style={({ pressed }) => [styles.headerTile, pressed && styles.headerTileOn]}>
          <Ionicons name="person-add-outline" size={px(20)} color={identityColors.black} />
        </Pressable>
      }>
      <FeatureQueryView feature="referrals" query={referrals}>
        {(data) => <Referrals data={data} reload={referrals.reload} />}
      </FeatureQueryView>
    </StepScreen>
  );
}

function Referrals({ data, reload }: { data: MyReferrals; reload: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [filter, setFilter] = useState<Filter>('all');
  const invitations = data.invitations;
  const joined = invitations.filter((item) => item.status !== 'shared').length;
  const verified = invitations.filter((item) => item.status === 'active').length;
  const shown = invitations.filter((item) =>
    filter === 'verified' ? item.status === 'active' : filter === 'pending' ? item.status !== 'active' : true,
  );
  const again = useApiAction(async () => {
    const made = await api().createInvitation(language);
    const outcome = await shareText(made.preview);
    if (outcome === 'dismissed') await api().cancelInvitation(made.number).catch(() => undefined);
    reload();
  });

  return (
    <>
      <View style={styles.top}>
        <View style={styles.stats}>
          <Stat value={invitations.length} label={t('m.referrals.invited')} />
          <Stat value={joined} label={t('m.referrals.joined')} />
          <Stat value={verified} label={t('m.referrals.verified')} />
        </View>
        <View style={styles.chips} accessibilityRole="tablist" accessibilityLabel={t('m.referrals.show')}>
          {(['all', 'pending', 'verified'] as const).map((key) => {
            const on = key === filter;
            return (
              <Pressable
                key={key}
                onPress={() => setFilter(key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
                <Label size={15} weight={600} color={on ? colors.onPrimary : identityColors.black}>
                  {t(`m.referrals.filter_${key}`)}
                </Label>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.listAndNote}>
        {shown.length === 0 ? (
          <View style={styles.empty}>
            <Label size={13} color={colors.textMuted}>
              {t('m.referrals.none')}
            </Label>
          </View>
        ) : (
          <View style={styles.list}>
            {shown.map((item, index) => (
              <Fragment key={item.number}>
                {index > 0 ? <Divider /> : null}
                <Row item={item} onSendAgain={() => void again.run()} />
              </Fragment>
            ))}
          </View>
        )}
        {again.error ? <Notice tone="error">{errorMessage(t, again.error, 'referrals')}</Notice> : null}
        <View style={styles.note}>
          <Ionicons name="lock-closed-outline" size={px(16)} color={colors.textSecondary} />
          <Label size={13} color={colors.textMuted} style={styles.flex}>
            {t('m.referrals.privacyLine')}
          </Label>
        </View>
      </View>
    </>
  );
}

function Row({ item, onSendAgain }: { item: Invitation; onSendAgain: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const number = String(item.number).padStart(2, '0');
  const name = t('m.referrals.invitationNumber', { number });
  const when = t('m.referrals.sharedOn', { date: formatDayMonth(item.createdAt, language) });
  const stale = item.status === 'shared' && Date.now() - new Date(item.createdAt).getTime() > SEND_AGAIN_AFTER_MS;

  return (
    <View style={styles.row}>
      <View style={styles.rowMain} accessible accessibilityLabel={`${name}. ${when}. ${t(`m.referrals.state_${item.status}`)}`}>
        <View style={styles.avatar}>
          <Label size={13} weight={700} color={homeColors.shortcutAmberIcon}>
            {number}
          </Label>
        </View>
        <View style={styles.flex}>
          <Label size={15} weight={700} color={identityColors.black}>
            {name}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {when}
          </Label>
        </View>
      </View>
      {stale ? (
        <Pressable onPress={onSendAgain} accessibilityRole="button" accessibilityLabel={`${t('m.referrals.sendAgain')}: ${name}`} hitSlop={6}>
          <Label size={13} weight={700} color={colors.primary}>
            {t('m.referrals.sendAgain')}
          </Label>
        </Pressable>
      ) : (
        <StatePill status={item.status} />
      )}
    </View>
  );
}

/** Figma's pills: "✓ Verified" in green, "In review" in amber, "Not joined" in grey. */
function StatePill({ status }: { status: Invitation['status'] }) {
  const { t } = useTranslation();
  const tone =
    status === 'active'
      ? { background: homeColors.shortcutGreen, color: homeColors.shortcutGreenIcon }
      : status === 'pending'
        ? { background: homeColors.shortcutAmber, color: homeColors.shortcutAmberIcon }
        : { background: colors.surfaceVariant, color: colors.textSecondary };
  return (
    <View style={[styles.pill, { backgroundColor: tone.background }]}>
      {status === 'active' ? <Ionicons name="checkmark" size={px(12)} color={tone.color} /> : null}
      <Label size={13} weight={600} color={tone.color}>
        {t(`m.referrals.state_${status}`)}
      </Label>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${value} ${label}`}>
      <Label size={22} weight={700}>
        {String(value)}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {label}
      </Label>
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1, minWidth: 0 },
  headerTile: { width: 45, height: 41, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page },
  headerTileOn: { backgroundColor: colors.track },
  // Figma 97:270: the three figures, then the filter buttons 20 under them.
  top: { gap: 20 },
  stats: { flexDirection: 'row', gap: 11 },
  stat: { flex: 1, minHeight: 72, padding: 11, borderRadius: 15, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { minHeight: 41, paddingHorizontal: 20, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary },
  chipOff: { borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  listAndNote: { gap: 16 },
  // Figma 97:454: one white card, rows 39 tall with a line between.
  list: { gap: 17, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 39 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 41, height: 39, borderRadius: 20, borderWidth: 1, borderColor: identityColors.receiptEdge, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.shortcutAmber },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, minWidth: 78, height: 24, paddingHorizontal: 8, borderRadius: 10, justifyContent: 'center' },
  empty: { minHeight: 64, justifyContent: 'center', padding: 14, borderRadius: 15, backgroundColor: colors.card },
  note: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 45, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.track },
});
