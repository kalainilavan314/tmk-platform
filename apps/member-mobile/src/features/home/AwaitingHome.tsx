import Ionicons from '@expo/vector-icons/Ionicons';
import type { HomeView } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import { Fragment, type ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';

import { Card, Divider, Label } from '@/features/identity/parts';
import { useFeatureEnabled } from '@/lib/useFeatureEnabled';

import { SectionTitle } from './SectionTitle';
import { figmaStyles, px } from '@my-people/mobile-ui';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Stage = { stage: number | null; key: string; tone: 'amber' | 'green'; href: Href };

/** Where the member is on the way to an active membership: four stages, as H02's progress bar shows them. */
function reviewStage(home: HomeView): Stage {
  switch (home.identityState) {
    case 'not_submitted':
      return { stage: 1, key: 'not_submitted', tone: 'amber', href: '/verify' };
    case 'submitted':
      return { stage: 2, key: 'submitted', tone: 'amber', href: '/verify' };
    case 'in_review':
      return { stage: 3, key: 'in_review', tone: 'amber', href: '/verify' };
    case 'needs_update':
      return { stage: 3, key: 'needs_update', tone: 'amber', href: '/verify' };
    case 'unable_to_verify':
      return { stage: null, key: 'unable_to_verify', tone: 'amber', href: '/verify' };
    case 'verified':
      return { stage: 4, key: 'membership', tone: 'green', href: '/card' };
  }
}

/**
 * H02, Home while identity or membership is pending: the gold-edged status card with its stage and
 * four-part bar, what stays locked until then and why, and what is open now.
 */
export function AwaitingHome({ home }: { home: HomeView }) {
  return (
    <>
      <ReviewStatusCard home={home} />
      <LockedList home={home} />
      <OpenNow />
    </>
  );
}

function ReviewStatusCard({ home }: { home: HomeView }) {
  const { t } = useTranslation();
  const status = reviewStage(home);
  const pillIcon: IconName = status.tone === 'green' ? 'checkmark' : 'time-outline';
  const pillColor = status.tone === 'green' ? colors.successText : homeColors.nextText;

  return (
    <View style={styles.status}>
      <View style={styles.statusTop}>
        <View style={[styles.pill, { backgroundColor: status.tone === 'green' ? colors.successBackground : homeColors.nextTile }]}>
          <Ionicons name={pillIcon} size={px(15)} color={pillColor} accessible={false} />
          <Label size={13} weight={700} color={pillColor}>
            {t(`m.home.status_${status.key}`)}
          </Label>
        </View>
        <Pressable onPress={() => router.push(status.href)} accessibilityRole="link" hitSlop={10} style={styles.details}>
          <Label size={13} weight={700} color={colors.primary}>
            {t('m.home.statusDetails')}
          </Label>
        </Pressable>
      </View>
      <Label size={18} weight={700} header>
        {status.stage ? t('m.home.stageOf', { stage: status.stage, total: 4, name: t(`m.home.stage_${status.key}`) }) : t(`m.home.stage_${status.key}`)}
      </Label>
      {status.stage ? (
        <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {[1, 2, 3, 4].map((part) => (
            <View key={part} style={[styles.segment, part <= (status.stage ?? 0) && styles.segmentDone]} />
          ))}
        </View>
      ) : null}
      <Label size={13} weight={500} color={colors.textMuted}>
        {t(`m.home.statusNote_${status.key}`)}
      </Label>
    </View>
  );
}

// Figma H02 marks each row with the same green tick; the lock on the right says it is closed.
const LOCKABLE = ['card', 'events', 'report_issue'];

function LockedList({ home }: { home: HomeView }) {
  const { t } = useTranslation();
  const features = [...home.tabs, ...home.quickActions];
  const locked = LOCKABLE.map((key) => ({ key, feature: features.find((feature) => feature.key === key) })).filter(
    (item) => item.feature && !item.feature.available,
  );
  if (locked.length === 0) return null;
  const membershipOnly = locked.every((item) => item.feature?.reason === 'membership_not_active');

  return (
    <View style={styles.section}>
      <SectionTitle title={t(membershipOnly ? 'm.home.lockedUntilActive' : 'm.home.lockedUntilVerified')} />
      <Card style={styles.lockedCard}>
        {locked.map((item, index) => (
          <Fragment key={item.key}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.lockedRow} accessible accessibilityLabel={`${t(`m.home.locked_${item.key}`)}. ${t(`m.home.lockedWhy_${item.key}`)}. ${t('m.home.locked')}`}>
              <View style={styles.lockedTile}>
                <Ionicons name="checkmark" size={px(20)} color={colors.successText} />
              </View>
              <View style={styles.text}>
                <Label size={15} weight={700}>
                  {t(`m.home.locked_${item.key}`)}
                </Label>
                <Label size={13} color={colors.textMuted}>
                  {t(`m.home.lockedWhy_${item.key}`)}
                </Label>
              </View>
              <Ionicons name="lock-closed-outline" size={px(18)} color={colors.textSecondary} />
            </View>
          </Fragment>
        ))}
      </Card>
    </View>
  );
}

function OpenNow() {
  const { t } = useTranslation();
  const officialOn = useFeatureEnabled('official_content');
  const tiles: { key: string; icon: IconName; background: string; color: string; href: Href }[] = [
    { key: 'gallery', icon: 'image-outline', background: homeColors.shortcutAmber, color: homeColors.shortcutAmberIcon, href: '/gallery' },
    ...(officialOn
      ? [{ key: 'official', icon: 'megaphone-outline' as IconName, background: identityColors.infoPanel, color: identityColors.infoText, href: '/official/updates' as Href }]
      : []),
  ];

  return (
    <View style={styles.section}>
      <SectionTitle title={t('m.home.openNow')} />
      <View style={styles.tiles}>
        {tiles.map((tile) => (
          <Pressable
            key={tile.key}
            onPress={() => router.push(tile.href)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.openTile, pressed && styles.pressed]}>
            <View style={[styles.lockedTile, { backgroundColor: tile.background }]} accessible={false}>
              <Ionicons name={tile.icon} size={px(20)} color={tile.color} />
            </View>
            <Label size={15} weight={700}>
              {t(`m.home.open_${tile.key}`)}
            </Label>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = figmaStyles({
  status: { gap: 9, padding: 18, borderRadius: 15, borderWidth: 1, borderColor: homeColors.nextEdge, backgroundColor: homeColors.nextPanel },
  statusTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 25, paddingLeft: 7, paddingRight: 10, borderRadius: 20 },
  details: { minHeight: 25, justifyContent: 'center' },
  bar: { flexDirection: 'row', gap: 9, marginBottom: 2 },
  segment: { flex: 1, height: 6, borderRadius: 20, backgroundColor: colors.border },
  segmentDone: { backgroundColor: identityColors.progressGold },
  section: { gap: 16 },
  lockedCard: { paddingTop: 19, paddingBottom: 10, gap: 13 },
  lockedRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  lockedTile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: identityColors.acceptedTile },
  text: { flex: 1, minWidth: 0 },
  tiles: { flexDirection: 'row', gap: 24 },
  openTile: { flex: 1, gap: 8, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  pressed: { opacity: 0.85 },
});
