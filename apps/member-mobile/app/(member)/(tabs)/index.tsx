import type { HomeView } from '@my-people/api-client';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { AppText, Button, Notice, useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { ElectionBanner } from '@/features/election/ElectionBanner';
import { AwaitingHome } from '@/features/home/AwaitingHome';
import { HomeHero } from '@/features/home/HomeHero';
import { HomeShortcuts } from '@/features/home/HomeShortcuts';
import { NearYouEvent } from '@/features/home/NearYouEvent';
import { NextStepCard } from '@/features/home/NextStepCard';
import { OfficialUpdatesSection } from '@/features/home/OfficialUpdatesSection';
import { PromiseTrackerCard } from '@/features/home/PromiseTrackerCard';
import { SectionTitle } from '@/features/home/SectionTitle';
import { Label } from '@/features/identity/parts';
import { StaffWorkspaceCard } from '@/features/staff/StaffWorkspaceCard';
import { useMyStaffRoles } from '@/features/staff/useMyStaffRoles';
import { api } from '@/lib/api';

/**
 * Home as the owner's Figma draws it: H01 for Verified and Active members, H02 while identity or
 * membership is pending; the server decides which (FR-HOME-001). Safety alerts, an election notice
 * and the Staff section's entry appear only when they apply.
 */
export default function HomeScreen() {
  const home = useApiQuery(() => api().getHome());
  const reload = useCallback(() => home.reload(), [home.reload]);
  useReloadOnFocus(reload);

  return (
    <View style={styles.page}>
      <QueryView query={home}>
        {(data) => <HomeBody data={data} refreshing={home.loading} onRefresh={reload} />}
      </QueryView>
    </View>
  );
}

function HomeBody({ data, refreshing, onRefresh }: { data: HomeView; refreshing: boolean; onRefresh: () => void }) {
  const { t } = useTranslation();
  const roles = useMyStaffRoles();
  const active = data.layout === 'active';
  const area = data.gnName ?? data.districtName;
  const line = active ? [t('m.home.activeMember'), area].filter(Boolean).join(' · ') : null;

  return (
    <>
      <HomeHero name={data.displayName} line={line} search={active} />
      <ScrollView
        style={styles.body}
        contentContainerStyle={[styles.content, !active && styles.contentAwaiting]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
        <View style={[styles.column, !active && styles.columnAwaiting]}>
          {data.safetyAlerts > 0 ? (
            <Notice tone="warning" title={t('m.home.safetyBannerTitle', { count: data.safetyAlerts })}>
              <AppText step="secondary" tone="warning">
                {t('m.home.safetyBannerBody')}
              </AppText>
              <Button label={t('m.home.safetyBannerOpen')} variant="secondary" icon="warning-outline" onPress={() => router.push('/alerts')} />
            </Notice>
          ) : null}
          <ElectionBanner />

          {active ? <ActiveHome data={data} /> : <AwaitingHome home={data} />}

          {/* Only for people with a staff role: the way into the Staff section (OD-26). */}
          {roles.assignments.length > 0 ? <StaffWorkspaceCard roles={roles} /> : null}
        </View>
      </ScrollView>
    </>
  );
}

/** H01: the next step, the four shortcuts, the next event near the member, the newest official update. */
function ActiveHome({ data }: { data: HomeView }) {
  const { t } = useTranslation();
  return (
    <>
      {data.nextStep ? <NextStepCard step={data.nextStep} /> : null}
      <HomeShortcuts home={data} />
      <View style={styles.section}>
        <SectionTitle title={t('m.home.nearYou')} action={t('m.home.allEvents')} onAction={() => router.push('/events')} />
        {data.comingUp ? (
          <NearYouEvent event={data.comingUp} />
        ) : (
          <View style={styles.empty}>
            <Label size={13} color={colors.textMuted}>
              {t('m.home.noEvents')}
            </Label>
          </View>
        )}
      </View>
      <OfficialUpdatesSection />
      {/* M18: the Promise Tracker is on Home as well as in the Community Hub; left out while it is off. */}
      {data.promises?.feature.available ? (
        <View style={styles.section}>
          <SectionTitle title={t('m.home.feature_promises')} action={t('m.common.seeAll')} onAction={() => router.push('/promises')} />
          <PromiseTrackerCard summary={data.promises} />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  body: { flex: 1 },
  content: { paddingHorizontal: 28, paddingTop: 34, paddingBottom: 32 },
  contentAwaiting: { paddingHorizontal: 30, paddingTop: 43 },
  column: { width: '100%', maxWidth: 384, alignSelf: 'center', gap: 20 },
  // Figma H02 spaces its blocks 16 apart; H01 uses 20.
  columnAwaiting: { gap: 16 },
  section: { gap: 8 },
  empty: { minHeight: 64, justifyContent: 'center', padding: 14, borderRadius: 15, backgroundColor: colors.card },
});
