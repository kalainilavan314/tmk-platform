import Ionicons from '@expo/vector-icons/Ionicons';
import type { IdentityReview } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, tints } from '@my-people/design-tokens/mobile';
import { Button, formatDateTime, useLanguage, figmaStyles, px } from '@my-people/mobile-ui';

import { ZigzagEdge } from '@/components/ZigzagEdge';

import { Label, Panel, Pill } from './parts';

type Step = { title: string; detail: string; state: 'done' | 'current' | 'waiting' };

/** One stop on the review's line: green tick when done, red ring for now, grey ring still to come. */
function TimelineStop({ step, last, nextDone }: { step: Step; last: boolean; nextDone: boolean }) {
  return (
    <View style={styles.stop}>
      <View style={styles.rail}>
        <View style={[styles.dot, step.state === 'done' && styles.dotDone, step.state === 'current' && styles.dotCurrent]}>
          {step.state === 'done' ? <Ionicons name="checkmark" size={px(15)} color={colors.onPrimary} accessible={false} /> : null}
        </View>
        {last ? null : <View style={[styles.line, step.state === 'done' && nextDone && styles.lineDone]} />}
      </View>
      <View style={[styles.stopText, !last && styles.stopGap]}>
        <Label size={15} weight={700}>
          {step.title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {step.detail}
        </Label>
      </View>
    </View>
  );
}

const EXPLORE: { key: string; href: Href; tint: { background: string; icon: string } }[] = [
  { key: 'exploreEvents', href: '/events', tint: tints.brand },
  { key: 'exploreGallery', href: '/gallery', tint: tints.sand },
  { key: 'explorePromises', href: '/promises', tint: tints.green },
];

/**
 * A10 "Your identity is being checked": the red header with the receipt, where the review is on its
 * way (submitted, files received, team review, decision), places to look round meanwhile and what
 * opens after approval. A person decides (FR-IDV-001); the member is told when they have.
 */
export function ReviewPending({ review }: { review: IdentityReview }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const steps: Step[] = [
    { title: t('m.verify.lineSubmitted'), detail: formatDateTime(review.submittedAt, language), state: 'done' },
    { title: t('m.verify.lineFiles'), detail: t('m.verify.lineFilesDetail'), state: 'done' },
    { title: t('m.verify.lineTeam'), detail: t('m.verify.lineTeamDetail'), state: 'current' },
    { title: t('m.verify.lineDecision'), detail: t('m.verify.lineDecisionDetail'), state: 'waiting' },
  ];

  return (
    <View style={styles.page}>
      <SafeAreaView edges={['top']} style={styles.hero}>
        <View style={styles.heroTop}>
          <Pill tone="amber" label={t('m.verify.status_in_review')} />
          <Pressable
            onPress={() => router.push('/notifications')}
            accessibilityRole="button"
            accessibilityLabel={t('m.home.notifications')}
            style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
            <Ionicons name="notifications-outline" size={px(18)} color={colors.onPrimary} />
          </Pressable>
        </View>
        <View style={styles.heroText}>
          <Label size={26} weight={700} color={colors.onPrimary} header>
            {t('m.verify.beingChecked')}
          </Label>
          <Label size={15} weight={500} color={colors.onPrimary}>
            {t('m.verify.receipt', { ref: review.reviewRef })}
          </Label>
        </View>
      </SafeAreaView>
      <ZigzagEdge />

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        <View style={styles.column}>
          <View style={styles.timeline} accessibilityRole="list">
            {steps.map((step, index) => (
              <TimelineStop key={step.title} step={step} last={index === steps.length - 1} nextDone={steps[index + 1]?.state === 'done'} />
            ))}
          </View>
          <View style={styles.explore}>
            <Label size={17} weight={700} header>
              {t('m.verify.exploreTitle')}
            </Label>
            <View style={styles.tiles}>
              {EXPLORE.map((item) => (
                <Pressable key={item.key} onPress={() => router.push(item.href)} accessibilityRole="button" style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
                  <View style={[styles.tileIcon, { backgroundColor: item.tint.background }]}>
                    <Ionicons name="shield-checkmark-outline" size={px(26)} color={item.tint.icon} accessible={false} />
                  </View>
                  <Label size={12} weight={700} align="center">
                    {t(`m.verify.${item.key}`)}
                  </Label>
                </Pressable>
              ))}
            </View>
          </View>
          <Panel tone="grey" icon="lock-closed-outline">
            {t('m.verify.unlockAfter')}
          </Panel>
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <View style={styles.footerColumn}>
          <Button label={t('m.verify.goHome')} onPress={() => router.replace('/')} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  hero: { backgroundColor: colors.primary, paddingHorizontal: 31, paddingTop: 22, paddingBottom: 22 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  bell: {
    width: 39,
    height: 38,
    borderRadius: 10,
    marginTop: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: { gap: 15, marginTop: 24 },
  body: { flex: 1, borderBottomWidth: 1, borderBottomColor: colors.border },
  bodyContent: { paddingHorizontal: 29, paddingTop: 20, paddingBottom: 28 },
  column: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 24 },
  timeline: { backgroundColor: colors.card, borderRadius: 15, padding: 10 },
  stop: { flexDirection: 'row', gap: 9 },
  rail: { width: 25, alignItems: 'center' },
  dot: { width: 25, height: 25, borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.successText, borderColor: colors.successText },
  dotCurrent: { borderWidth: 5, borderColor: colors.primary },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: -1 },
  lineDone: { backgroundColor: colors.successText },
  stopText: { flex: 1 },
  stopGap: { paddingBottom: 14 },
  explore: { gap: 16 },
  tiles: { flexDirection: 'row', gap: 18 },
  tile: { flex: 1, backgroundColor: colors.card, borderRadius: 15, padding: 10, alignItems: 'center', gap: 10 },
  tileIcon: { width: 70, height: 65, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  footer: { backgroundColor: colors.card, paddingHorizontal: 29, paddingTop: 22, paddingBottom: 18 },
  footerColumn: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 14 },
  pressed: { opacity: 0.8 },
});
