import type { HomeView } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import { useCallback } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, spacing } from '@my-people/design-tokens/mobile';

import {
  AppText,
  Button,
  formatDateTime,
  IconTile,
  Notice,
  Screen,
  SurfaceCard,
  useApiQuery,
  useLanguage,
  useLocalized,
  useReloadOnFocus,
} from '@my-people/mobile-ui';

import { PhotoBackdrop } from '@/components/PhotoBackdrop';
import { QueryView } from '@/components/QueryView';
import { ElectionBanner } from '@/features/election/ElectionBanner';
import { EventRow } from '@/features/events/EventRow';
import { QuickActionCard } from '@/features/home/QuickActionCard';
import { MemberWelcomeCard } from '@/features/home/MemberWelcomeCard';
import { PromiseTrackerCard } from '@/features/home/PromiseTrackerCard';
import { StaffWorkspaceCard } from '@/features/staff/StaffWorkspaceCard';
import { useMyStaffRoles } from '@/features/staff/useMyStaffRoles';
import { api } from '@/lib/api';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';

type NextStep = NonNullable<HomeView['nextStep']>;

function nextStepRoute(step: NextStep): Href {
  switch (step.kind) {
    case 'correct_identity':
    case 'submit_identity':
      return '/verify';
    case 'event_soon':
      return step.eventId ? { pathname: '/events/[id]', params: { id: step.eventId } } : '/events';
    case 'confirm_recovery_number':
      return { pathname: '/profile/recovery-number', params: { from: 'home' } };
    case 'complete_profile':
      return '/profile/edit';
  }
}

/** H01 for Verified and Active members, H02 while identity or membership is pending; the server decides which. */
export default function HomeScreen() {
  const home = useApiQuery(() => api().getHome());

  const reload = useCallback(() => {
    home.reload();
  }, [home.reload]);
  useReloadOnFocus(reload);

  return (
    <Screen
      edges={[]}
      maxContentWidth={720}
      backdrop={<PhotoBackdrop />}
      onRefresh={reload}
      refreshing={home.loading && home.data !== undefined}>
      <QueryView query={home}>{(data) => <HomeBody data={data} />}</QueryView>
    </Screen>
  );
}

function HomeBody({ data }: { data: HomeView }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const next = data.nextStep;
  const showComingUp = next?.kind !== 'event_soon';
  const roles = useMyStaffRoles();
  const staff = roles.assignments.length > 0;
  const { largeText } = useResponsiveLayout();

  return (
    <>
      <MemberWelcomeCard membershipState={data.membershipState} />
      <ElectionBanner />

      {data.safetyAlerts > 0 ? (
        <Notice tone="warning" title={t('m.home.safetyBannerTitle', { count: data.safetyAlerts })}>
          <AppText step="secondary" tone="warning">
            {t('m.home.safetyBannerBody')}
          </AppText>
          <Button label={t('m.home.safetyBannerOpen')} variant="secondary" icon="warning-outline" onPress={() => router.push('/alerts')} />
        </Notice>
      ) : null}

      {data.layout === 'awaiting_review' && !next ? (
        <Notice tone="warning" title={t('m.home.awaitingTitle')}>
          <AppText step="secondary" tone="warning">
            {t('m.home.awaitingBody')}
          </AppText>
          <Button label={t('m.home.viewVerification')} variant="secondary" onPress={() => router.push('/verify')} />
        </Notice>
      ) : null}

      {/* The next step as one small warning row (owner's request, 29 November 2026): the whole row opens it. */}
      {next ? (
        <Pressable
          onPress={() => router.push(nextStepRoute(next))}
          accessibilityRole="link"
          accessibilityLabel={`${t('m.home.nextStep')}: ${t(`m.home.next_${next.kind}`)}`}
          style={({ pressed }) => [styles.nextStep, pressed && styles.nextStepPressed]}>
          <Ionicons name="alert-circle-outline" size={22} color={colors.warning} accessibilityElementsHidden importantForAccessibility="no" />
          <View style={styles.nextStepText}>
            <AppText step="caption" tone="warning">
              {t('m.home.nextStep')}
            </AppText>
            <AppText step="card" numberOfLines={2}>
              {t(`m.home.next_${next.kind}`)}
            </AppText>
            {next.kind === 'event_soon' && next.eventTitleEn ? (
              <AppText step="caption" tone="secondary" numberOfLines={1}>
                {localized(next.eventTitleEn, next.eventTitleTa ?? '')}
                {next.startsAt ? ` · ${formatDateTime(next.startsAt, language)}` : ''}
              </AppText>
            ) : null}
            {next.reviewRef ? (
              <AppText step="caption" tone="muted" mono>
                {next.reviewRef}
              </AppText>
            ) : null}
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.warning} accessibilityElementsHidden importantForAccessibility="no" />
        </Pressable>
      ) : null}

      {/* Only for people with a staff role: their tier, and the way into the Staff section, which
          asks for the authenticator code (OD-26, one app for members and staff). */}
      {staff ? <StaffWorkspaceCard roles={roles} /> : null}

      <AppText step="section" accessibilityRole="header" style={[styles.sectionTitle, largeText && styles.responsiveSectionTitle]}>
        {t('m.home.quickActions')}
      </AppText>
      <View style={styles.actionGrid}>
        {/* The owner's layout (29 November 2026): the first action wide, the next two side by side,
            any others as horizontal cards. */}
        {data.quickActions.map((feature, index) => (
          <QuickActionCard key={feature.key} feature={feature} shape={index === 0 ? 'hero' : index <= 2 ? 'half' : 'row'} />
        ))}
      </View>

      {showComingUp ? (
        <>
          <View style={styles.sectionRow}>
            <AppText
              step="section"
              accessibilityRole="header"
              style={[styles.flex, styles.sectionTitle, largeText && styles.responsiveSectionTitle]}>
              {t('m.home.comingUp')}
            </AppText>
            <Button label={t('m.common.seeAll')} variant="quiet" onPress={() => router.push('/events')} />
          </View>
          {data.comingUp ? (
            <EventRow event={data.comingUp} />
          ) : (
            <SurfaceCard variant="glass" style={styles.emptyEvents}>
              <View style={styles.emptyEventCopy}>
                <IconTile icon="calendar-outline" tint="brand" />
                <AppText step="body" tone="secondary" style={styles.flex}>
                  {t('m.home.noEvents')}
                </AppText>
              </View>
              <Button label={t('m.home.browseEvents')} variant="secondary" onPress={() => router.push('/events')} />
            </SurfaceCard>
          )}
        </>
      ) : null}

      {/* M18: the Promise Tracker is on Home as well as in the Community Hub. An API from before
          this addition sends no summary, so the section is left out rather than failing. */}
      {data.promises ? (
        <>
          <View style={styles.sectionRow}>
            <AppText
              step="section"
              accessibilityRole="header"
              style={[styles.flex, styles.sectionTitle, largeText && styles.responsiveSectionTitle]}>
              {t('m.home.feature_promises')}
            </AppText>
            {data.promises.feature.available ? (
              <Button label={t('m.common.seeAll')} variant="quiet" onPress={() => router.push('/promises')} />
            ) : null}
          </View>
          <PromiseTrackerCard summary={data.promises} />
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  nextStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: 56,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    backgroundColor: colors.warningBackground,
  },
  nextStepPressed: { opacity: 0.85 },
  nextStepText: { flex: 1, minWidth: 0, gap: 1 },
  sectionTitle: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
  responsiveSectionTitle: { fontSize: 18, lineHeight: 27 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  sectionRow: { flexDirection: 'row', alignItems: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  emptyEvents: { gap: spacing[4] },
  emptyEventCopy: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  flex: { flex: 1 },
});
