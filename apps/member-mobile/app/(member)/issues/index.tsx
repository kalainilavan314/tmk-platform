import type { AreaUpdate, IssueSummary, MyArea } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, formatDateTime, useApiQuery, useLanguage, useLocalized, useReloadOnFocus, figmaStyles, px } from '@my-people/mobile-ui';

import { PanelTabs } from '@/components/PanelTabs';
import { StepScreen } from '@/components/StepScreen';
import { GnOutlineMap } from '@/features/area/GnOutlineMap';
import { Card, Label } from '@/features/identity/parts';
import { IssueCard } from '@/features/issues/IssueCard';
import { IssuesQueryView } from '@/features/issues/IssuesQueryView';
import { IssueStatusPill } from '@/features/issues/IssueStatusPill';
import { NoAreaNotice } from '@/features/issues/NoAreaNotice';
import { api } from '@/lib/api';

type Segment = 'issues' | 'projects' | 'updates';

function segmentFrom(param: string | undefined): Segment {
  return param === 'projects' || param === 'updates' ? param : 'issues';
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * H05 My area: Issues, Projects and Updates published for the member's GN division (FR-RPT-001, 003),
 * exactly as Figma draws it. The map button shows the division's outline above the list (the same
 * static map as the report form); no issue is pinned on it, since issues carry no coordinates.
 * Home's Local reports and Area projects tiles open it on their own segment (?segment=issues or projects).
 */
export default function MyAreaScreen() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const { segment: param } = useLocalSearchParams<{ segment?: string }>();
  const area = useApiQuery(() => api().getMyArea());
  useReloadOnFocus(area.reload);
  const gnName = area.data?.gnNameEn ? localized(area.data.gnNameEn, area.data.gnNameTa ?? '') : undefined;
  const [showMap, setShowMap] = useState(false);
  const gnCode = area.data?.gnCode ?? null;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <StepScreen
      title={t('m.issues.title')}
      subtitle={gnName}
      steps={0}
      current={0}
      panelTop={22}
      gap={24}
      onBack={back}
      action={gnCode ? <MapButton open={showMap} onPress={() => setShowMap((open) => !open)} /> : null}
      footer={
        area.data?.hasArea ? (
          <Button label={t('m.issues.reportConcern')} icon="add" onPress={() => router.push('/issues/report')} />
        ) : undefined
      }>
      {showMap && gnCode ? <GnOutlineMap gnCode={gnCode} label={t('m.issues.mapLabel', { name: gnName ?? '' })} /> : null}
      <IssuesQueryView query={area}>{(data) => <AreaBody area={data} initial={segmentFrom(param)} />}</IssuesQueryView>
    </StepScreen>
  );
}

function AreaBody({ area, initial }: { area: MyArea; initial: Segment }) {
  const { t } = useTranslation();
  const [segment, setSegment] = useState<Segment>(initial);
  useEffect(() => setSegment(initial), [initial]);

  if (!area.hasArea) return <NoAreaNotice />;

  const open = area.issues.filter((issue) => issue.status !== 'resolved' && issue.status !== 'declined').length;
  const recent = area.updates.filter((update) => Date.now() - new Date(update.at).getTime() < WEEK_MS).length;

  return (
    <>
      <View style={styles.top}>
        <View style={styles.stats}>
          <Stat value={open} label={t('m.issues.statOpen')} />
          <Stat value={area.projects.length} label={t('m.issues.statProjects')} />
          <Stat value={recent} label={t('m.issues.statNewUpdates')} />
        </View>
        <PanelTabs
          label={t('m.issues.show')}
          selected={segment}
          onSelect={setSegment}
          tabWidth={98}
          gap={39}
          options={[
            { key: 'issues', label: t('m.issues.segmentIssues') },
            { key: 'projects', label: t('m.issues.segmentProjects') },
            { key: 'updates', label: t('m.issues.segmentUpdates') },
          ]}
        />
      </View>

      {segment === 'issues' ? <IssueList issues={area.issues} empty={t('m.issues.noIssues')} /> : null}
      {segment === 'projects' ? <IssueList issues={area.projects} empty={t('m.issues.noProjects')} /> : null}
      {segment === 'updates' ? <UpdateList updates={area.updates} /> : null}
    </>
  );
}

/** Figma 61:1528: the map mark in a 45 x 41 page-coloured tile at the header's right. */
function MapButton({ open, onPress }: { open: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={open ? t('m.issues.hideMap') : t('m.issues.showMap')}
      accessibilityState={{ expanded: open }}
      hitSlop={4}
      style={({ pressed }) => [styles.mapButton, (pressed || open) && styles.mapButtonOn]}>
      <Svg width={px(20)} height={px(19.78)} viewBox="0 0 20 19.7831">
        <Path
          d="M6.368 2.68165L3.632 1.76865C3.33133 1.66851 3.01118 1.64125 2.69791 1.68911C2.38464 1.73698 2.08723 1.8586 1.83019 2.04396C1.57315 2.22932 1.36383 2.47311 1.21949 2.75523C1.07516 3.03736 0.999924 3.34974 1 3.66665V15.4496C0.999899 15.8696 1.13198 16.2789 1.37752 16.6195C1.62305 16.9602 1.96959 17.2149 2.368 17.3476L6.368 18.6806C6.77825 18.8173 7.22175 18.8173 7.632 18.6806L12.368 17.1026C12.7786 16.9658 13.2224 16.9658 13.633 17.1026L16.368 18.0146C16.6687 18.1148 16.9888 18.1421 17.3021 18.0942C17.6154 18.0463 17.9128 17.9247 18.1698 17.7393C18.4269 17.554 18.6362 17.3102 18.7805 17.0281C18.9248 16.7459 19.0001 16.4336 19 16.1166V4.33365C19.0002 3.91384 18.8682 3.50463 18.6229 3.16398C18.3775 2.82333 18.0312 2.56852 17.633 2.43565L13.633 1.10265C13.2224 0.965784 12.7786 0.965784 12.368 1.10265L7.631 2.68065C7.22074 2.81729 6.77725 2.81729 6.367 2.68065"
          stroke={identityColors.black}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Path d="M7 2.89165V18.8916M13 0.891648V16.8916" stroke={identityColors.black} strokeWidth={2} strokeLinejoin="round" fill="none" />
      </Svg>
    </Pressable>
  );
}

/** Figma's three figure cards: the number large, what it counts under it. */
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

function IssueList({ issues, empty }: { issues: IssueSummary[]; empty: string }) {
  if (issues.length === 0) return <EmptyCard text={empty} />;
  return (
    <View style={styles.list}>
      {issues.map((issue) => (
        <IssueCard key={issue.id} issue={issue} />
      ))}
    </View>
  );
}

function EmptyCard({ text }: { text: string }) {
  return (
    <Card style={styles.empty}>
      <Label size={13} color={colors.textMuted}>
        {text}
      </Label>
    </Card>
  );
}

/** Each published stage change in the area, newest first, in the issue cards' style. */
function UpdateList({ updates }: { updates: AreaUpdate[] }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  if (updates.length === 0) return <EmptyCard text={t('m.issues.noUpdates')} />;
  return (
    <View style={styles.list}>
      {updates.map((update) => {
        const title = localized(update.titleEn, update.titleTa) || t('m.issues.untitled');
        const moved = t('m.issues.movedTo', { number: update.stage, stage: t(`m.issues.stage_${update.stage}`) });
        const when = formatDateTime(update.at, language);
        return (
          <Pressable
            key={`${update.issueId}-${update.at}`}
            onPress={() => router.push({ pathname: '/issues/[id]', params: { id: update.issueId } })}
            accessibilityRole="button"
            accessibilityLabel={`${title}. ${moved}. ${t(`m.issues.status_${update.status}`)}. ${when}`}
            accessibilityHint={t('m.issues.opensIssue')}
            style={({ pressed }) => [styles.update, pressed && styles.pressed]}>
            <IssueStatusPill status={update.status} />
            <Label size={16} weight={700}>
              {title}
            </Label>
            <Label size={13} weight={500} color={colors.textMuted}>
              {`${moved} · ${when}`}
            </Label>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = figmaStyles({
  top: { gap: 20 },
  stats: { flexDirection: 'row', gap: 11 },
  mapButton: { width: 45, height: 41, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page },
  mapButtonOn: { backgroundColor: colors.border },
  stat: { flex: 1, minHeight: 72, padding: 10, borderRadius: 15, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  list: { gap: 20 },
  empty: { minHeight: 64, justifyContent: 'center', padding: 14 },
  update: { gap: 9, paddingHorizontal: 19, paddingVertical: 16, borderRadius: 15, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  pressed: { opacity: 0.85 },
});
