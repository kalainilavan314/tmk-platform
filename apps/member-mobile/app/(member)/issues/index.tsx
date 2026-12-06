import Ionicons from '@expo/vector-icons/Ionicons';
import type { AreaUpdate, IssueSummary, MyArea } from '@my-people/api-client';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { Fragment, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, formatDateTime, SegmentedControl, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, IconRow, IconTile, Label } from '@/features/identity/parts';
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
 * as Figma draws it. A list only: there are no GN boundaries to draw a map from, and a made-up map
 * would pretend to know where things are, so Figma's map button is left out. Home's Local reports and
 * Area projects tiles open it on their own segment (?segment=issues or projects).
 */
export default function MyAreaScreen() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const { segment: param } = useLocalSearchParams<{ segment?: string }>();
  const area = useApiQuery(() => api().getMyArea());
  useReloadOnFocus(area.reload);
  const gnName = area.data?.gnNameEn ? localized(area.data.gnNameEn, area.data.gnNameTa ?? '') : undefined;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <StepScreen
      title={t('m.issues.title')}
      subtitle={gnName}
      steps={0}
      current={0}
      panelTop={22}
      gap={20}
      onBack={back}
      footer={
        area.data?.hasArea ? (
          <Button label={t('m.issues.reportConcern')} icon="add" onPress={() => router.push('/issues/report')} />
        ) : undefined
      }>
      <IssuesQueryView query={area}>{(data) => <AreaBody area={data} initial={segmentFrom(param)} />}</IssuesQueryView>
    </StepScreen>
  );
}

function AreaBody({ area, initial }: { area: MyArea; initial: Segment }) {
  const { t } = useTranslation();
  const [segment, setSegment] = useState<Segment>(initial);
  useEffect(() => setSegment(initial), [initial]);

  if (!area.hasArea) {
    return (
      <>
        <NoAreaNotice />
        <MoreLinks />
      </>
    );
  }

  const open = area.issues.filter((issue) => issue.status !== 'resolved' && issue.status !== 'declined').length;
  const recent = area.updates.filter((update) => Date.now() - new Date(update.at).getTime() < WEEK_MS).length;

  return (
    <>
      <View style={styles.stats}>
        <Stat value={open} label={t('m.issues.statOpen')} />
        <Stat value={area.projects.length} label={t('m.issues.statProjects')} />
        <Stat value={recent} label={t('m.issues.statNewUpdates')} />
      </View>

      <SegmentedControl
        label={t('m.issues.show')}
        selected={segment}
        onSelect={setSegment}
        options={[
          { key: 'issues', label: t('m.issues.segmentIssues') },
          { key: 'projects', label: t('m.issues.segmentProjects') },
          { key: 'updates', label: t('m.issues.segmentUpdates') },
        ]}
      />

      {segment === 'issues' ? <IssueList issues={area.issues} empty={t('m.issues.noIssues')} /> : null}
      {segment === 'projects' ? <IssueList issues={area.projects} empty={t('m.issues.noProjects')} /> : null}
      {segment === 'updates' ? <UpdateList updates={area.updates} /> : null}

      <MoreLinks />
    </>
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

/** The member's own reports and the area scorecards: not in Figma's frame, but still needed to reach H09 and M20. */
function MoreLinks() {
  const { t } = useTranslation();
  const links: { key: string; icon: 'document-text-outline' | 'stats-chart-outline'; title: string; hint: string; href: Href }[] = [
    { key: 'mine', icon: 'document-text-outline', title: t('m.issues.myReports'), hint: t('m.issues.myReportsHint'), href: '/issues/mine' },
    { key: 'scorecards', icon: 'stats-chart-outline', title: t('m.scorecards.title'), hint: t('m.scorecards.linkHint'), href: '/promises/scorecard' },
  ];
  return (
    <Card style={styles.links}>
      {links.map((link, index) => (
        <Fragment key={link.key}>
          {index > 0 ? <Divider /> : null}
          <Pressable
            onPress={() => router.push(link.href)}
            accessibilityRole="link"
            accessibilityLabel={`${link.title}. ${link.hint}`}
            style={({ pressed }) => [pressed && styles.pressed]}>
            <IconRow
              tile={<IconTile icon={link.icon} background={homeColors.shortcutBlue} color={homeColors.shortcutBlueIcon} size={19} />}
              title={link.title}
              detail={link.hint}
              right={<Ionicons name="chevron-forward" size={18} color={colors.textSecondary} accessible={false} />}
            />
          </Pressable>
        </Fragment>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 11 },
  stat: { flex: 1, minHeight: 72, padding: 10, borderRadius: 15, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  list: { gap: 20 },
  empty: { minHeight: 64, justifyContent: 'center', padding: 14 },
  update: { gap: 9, paddingHorizontal: 19, paddingVertical: 16, borderRadius: 15, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  pressed: { opacity: 0.85 },
  links: { paddingTop: 19, paddingBottom: 10, paddingHorizontal: 10, gap: 13 },
});
