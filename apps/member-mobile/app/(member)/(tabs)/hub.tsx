import Ionicons from '@expo/vector-icons/Ionicons';
import type { HomeView } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import { Fragment, useState, type ComponentProps } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors } from '@my-people/design-tokens/mobile';
import { useApiQuery, useReloadOnFocus, figmaStyles, px } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { RedHeader } from '@/components/RedHeader';
import { FEATURE_ICONS, FEATURE_ROUTES } from '@/features/home/features';
import { Card, Divider, IconRow, IconTile, Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

type Feature = HomeView['quickActions'][number];
type IconName = ComponentProps<typeof Ionicons>['name'];

/** Figma H04's eight tiles, in its order; a pair lists the key Home may use for the same service. */
const MAIN: (string | [string, string])[] = [
  'my_area',
  'report_issue',
  ['volunteer', 'volunteering'],
  'ideas',
  'surveys',
  'learning',
  'party_fund',
  'invite',
];

/**
 * Screens with no Home key of their own; each says "not open yet" while its switch is off. My reports
 * and the area scorecard sit here because Figma's H05 has no place for them.
 */
const EXTRA: { key: string; icon: IconName; label: string; hint: string; href: Href }[] = [
  { key: 'my_reports', icon: 'document-text-outline', label: 'm.issues.myReports', hint: 'm.issues.myReportsHint', href: '/issues/mine' },
  { key: 'scorecards', icon: 'stats-chart-outline', label: 'm.scorecards.title', hint: 'm.scorecards.linkHint', href: '/promises/scorecard' },
  { key: 'proposals', icon: 'document-attach-outline', label: 'm.ideas.tabProposals', hint: 'm.ideas.proposalsHint', href: '/ideas/proposals' },
  { key: 'town_halls', icon: 'mic-outline', label: 'm.townHalls.askTheLeader', hint: 'm.townHalls.linkHint', href: '/town-halls' },
  { key: 'official_updates', icon: 'document-text-outline', label: 'm.official.updatesTitle', hint: 'm.official.updatesHint', href: '/official/updates' },
  { key: 'official', icon: 'shield-checkmark-outline', label: 'm.official.title', hint: 'm.official.hubHint', href: '/official' },
  { key: 'election', icon: 'information-circle-outline', label: 'm.election.infoTitle', hint: 'm.election.infoHint', href: '/election' },
];

/**
 * H04 Community: the community hub, a destination inside Home rather than a sixth tab (BRD §15A.4).
 * Figma's eight services as two-column tiles, then "More services" opens the rest in a list.
 */
export default function HubScreen() {
  const { t } = useTranslation();
  const home = useApiQuery(() => api().getHome());
  const [more, setMore] = useState(false);

  return (
    <View style={styles.page}>
      <RedHeader title={t('m.hub.title')} line={t('m.hub.line')} />
      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={home.loading && home.data !== undefined} onRefresh={home.reload} />}>
        <View style={styles.column}>
          <QueryView query={home}>
            {(data) => {
              const all = [...data.quickActions, ...data.tabs, ...data.hub.services];
              const find = (key: string) => all.find((feature) => feature.key === key);
              const main = MAIN.map((entry) => (typeof entry === 'string' ? find(entry) : (find(entry[0]) ?? find(entry[1])))).filter(
                (feature): feature is Feature => feature !== undefined,
              );
              const shown = new Set(main.map((feature) => feature.key));
              if (shown.has('volunteer')) shown.add('volunteering');
              const rest = data.hub.services.filter((feature) => !shown.has(feature.key));
              return (
                <>
                  <View style={styles.grid}>
                    {main.map((feature, index) => (
                      <ServiceTile key={feature.key} feature={feature} tone={index % 2 === 0 ? 'amber' : 'blue'} />
                    ))}
                  </View>
                  <Pressable
                    onPress={() => setMore((open) => !open)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: more }}
                    aria-expanded={more}
                    style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}>
                    <Label size={18} weight={700}>
                      {t('m.hub.moreServices')}
                    </Label>
                    <Ionicons name={more ? 'chevron-up' : 'chevron-forward'} size={px(18)} color={colors.text} accessible={false} />
                  </Pressable>
                  {more ? <MoreServices rest={rest} /> : null}
                </>
              );
            }}
          </QueryView>
        </View>
      </ScrollView>
    </View>
  );
}

/** Why a service cannot be opened, or nothing when it can. */
function useLock() {
  const { t } = useTranslation();
  return (feature: Feature): string | null => {
    if (!feature.available) return t(`m.home.reason_${feature.reason}`, { defaultValue: t('m.home.locked') });
    return FEATURE_ROUTES[feature.key] ? null : t('m.common.notBuilt');
  };
}

function ServiceTile({ feature, tone }: { feature: Feature; tone: 'amber' | 'blue' }) {
  const { t } = useTranslation();
  const lockReason = useLock()(feature);
  const route = FEATURE_ROUTES[feature.key];
  const openSurveys = useOpenSurveys(feature.key === 'surveys' && lockReason === null);
  // Figma names a few services differently here ("Report a concern").
  const label = t(`m.hub.label_${feature.key}`, { defaultValue: t(`m.home.feature_${feature.key}`, { defaultValue: feature.key }) });
  // Figma: Surveys says how many are waiting for the member ("1 open for you").
  const hint =
    lockReason ??
    (openSurveys > 0 ? t('m.hub.surveysOpen', { count: openSurveys }) : t(`m.hub.hint_${feature.key}`, { defaultValue: '' }));
  const amber = tone === 'amber';
  return (
    <Pressable
      onPress={() => route && router.push(route)}
      disabled={lockReason !== null}
      accessibilityRole="link"
      accessibilityLabel={[label, hint].filter(Boolean).join('. ')}
      accessibilityState={{ disabled: lockReason !== null }}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
      <View style={styles.tileTop}>
        <IconTile
          icon={FEATURE_ICONS[feature.key] ?? 'apps-outline'}
          background={amber ? homeColors.shortcutAmber : homeColors.shortcutBlue}
          color={amber ? homeColors.shortcutAmberIcon : homeColors.shortcutBlueIcon}
          size={20}
        />
        {lockReason ? <Ionicons name="lock-closed-outline" size={px(16)} color={colors.textSecondary} accessible={false} /> : null}
      </View>
      <Label size={15} weight={700}>
        {label}
      </Label>
      {hint ? (
        <Label size={13} color={colors.textMuted}>
          {hint}
        </Label>
      ) : null}
    </Pressable>
  );
}

/** Open surveys the member has not answered yet; 0 while surveys are off or the list fails. */
function useOpenSurveys(enabled: boolean): number {
  const surveys = useApiQuery(async () => (enabled ? api().listSurveys() : []), [enabled]);
  useReloadOnFocus(surveys.reload);
  return (surveys.data ?? []).filter((survey) => survey.receipt === null).length;
}

function MoreServices({ rest }: { rest: Feature[] }) {
  const { t } = useTranslation();
  const lock = useLock();
  const rows = [
    ...rest.map((feature) => ({
      key: feature.key,
      icon: FEATURE_ICONS[feature.key] ?? ('apps-outline' as IconName),
      label: t(`m.home.feature_${feature.key}`, { defaultValue: feature.key }),
      hint: lock(feature),
      href: lock(feature) === null ? FEATURE_ROUTES[feature.key] : undefined,
    })),
    ...EXTRA.map((extra) => ({ key: extra.key, icon: extra.icon, label: t(extra.label), hint: t(extra.hint), href: extra.href as Href | undefined })),
  ];
  return (
    <Card style={styles.moreList}>
      {rows.map((row, index) => (
        <Fragment key={row.key}>
          {index > 0 ? <Divider /> : null}
          <Pressable
            onPress={() => row.href && router.push(row.href)}
            disabled={!row.href}
            accessibilityRole="link"
            accessibilityLabel={[row.label, row.hint].filter(Boolean).join('. ')}
            accessibilityState={{ disabled: !row.href }}
            style={({ pressed }) => [pressed && styles.pressed]}>
            <IconRow
              tile={<IconTile icon={row.icon} background={homeColors.shortcutBlue} color={homeColors.shortcutBlueIcon} size={19} />}
              title={row.label}
              detail={row.hint}
              right={
                <Ionicons
                  name={row.href ? 'chevron-forward' : 'lock-closed-outline'}
                  size={px(row.href ? 18 : 16)}
                  color={colors.textSecondary}
                  accessible={false}
                />
              }
            />
          </Pressable>
        </Fragment>
      ))}
    </Card>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  body: { flex: 1 },
  content: { paddingHorizontal: 29, paddingTop: 43, paddingBottom: 32 },
  column: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 15 },
  // Figma: 177 x 113 tiles, 24 px apart across and 17 px down.
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 17 },
  tile: { flexBasis: '45%', flexGrow: 1, minHeight: 113, gap: 8, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  tileTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  pressed: { opacity: 0.8 },
  moreButton: {
    minHeight: 50,
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: colors.card,
  },
  moreList: { paddingTop: 19, paddingBottom: 10, paddingHorizontal: 10, gap: 13 },
});
