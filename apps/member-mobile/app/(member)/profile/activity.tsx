import Ionicons from '@expo/vector-icons/Ionicons';
import type { ActivityItem } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment, useMemo, useState, type ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px, useApiQuery, useLanguage, useReloadOnFocus } from '@my-people/mobile-ui';

import { FigmaSearch } from '@/components/FigmaSearch';
import { QueryView } from '@/components/QueryView';
import { HeaderTile, StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Filter = 'all' | 'reports' | 'events';

// Each kind's states already have words elsewhere in the app.
const STATE_KEYS: Record<string, string> = {
  identity_review: 'm.verify.status_',
  appeal: 'm.verify.appealState_',
  event: 'm.events.',
  removal_request: 'm.gallery.state_',
  area_change: 'm.profile.areaState_',
  privacy_request: 'm.profile.requestState_',
  volunteer_offer: 'm.profile.activityState_volunteer_offer_',
  idea: 'm.profile.activityState_idea_',
  survey_response: 'm.profile.activityState_survey_response_',
  proposal: 'm.profile.activityState_proposal_',
  course: 'm.profile.activityState_course_',
  committee_task: 'm.profile.activityState_committee_task_',
  appointment: 'm.representatives.state_',
};

// An issue report's state is its case stage; the member sees the same words as on the report.
const ISSUE_STATUS: Record<string, string> = {
  gn: 'received',
  returned: 'needs_details',
  ds: 'under_review',
  district: 'under_review',
  regional: 'under_review',
  executive: 'under_review',
  implementation: 'in_progress',
  resolved: 'resolved',
  declined: 'declined',
};

function stateKey(kind: string, state: string): string {
  if (kind === 'issue_report') {
    const status = ISSUE_STATUS[state];
    return status ? `m.issues.status_${status}` : `m.profile.activityState_issue_report_${state}`;
  }
  return `${STATE_KEYS[kind] ?? ''}${state}`;
}

/** Receipts that have a screen open it; the others are records only. */
function opener(kind: string, targetId: string): (() => void) | undefined {
  switch (kind) {
    case 'issue_report':
      return () => router.push({ pathname: '/issues/[id]', params: { id: targetId } });
    case 'volunteer_offer':
      return () => router.push('/volunteer/assignments');
    case 'idea':
      return () => router.push('/ideas');
    case 'survey_response': // the target is the survey: its receipt, or the form while answers can change
      return () => router.push({ pathname: '/surveys/[id]', params: { id: targetId } });
    case 'proposal':
      return () => router.push({ pathname: '/ideas/proposals/[id]', params: { id: targetId } });
    case 'course':
      return () => router.push({ pathname: '/learning/[course]', params: { course: targetId } });
    case 'committee_task': // the target is the committee, whose space lists the task
      return () => router.push({ pathname: '/committees/[id]', params: { id: targetId } });
    case 'appointment': // FR-APT-006: the follow-up note is on the appointment
      return () => router.push({ pathname: '/representatives/appointments/[id]', params: { id: targetId } });
    default:
      return undefined;
  }
}

/** P04's 39 × 38 tile per kind: red, amber, blue or green, as Figma colours contributions, surveys, concerns and events. */
const TILES: Partial<Record<ActivityItem['kind'], { icon: IconName; background: string; color: string }>> = {
  issue_report: { icon: 'flag-outline', background: identityColors.infoPanel, color: identityColors.infoText },
  survey_response: { icon: 'clipboard-outline', background: identityColors.amberPanel, color: identityColors.amberText },
  event: { icon: 'calendar-outline', background: identityColors.acceptedTile, color: colors.successText },
  identity_review: { icon: 'shield-checkmark-outline', background: identityColors.acceptedTile, color: colors.successText },
  appeal: { icon: 'shield-outline', background: identityColors.acceptedTile, color: colors.successText },
  volunteer_offer: { icon: 'hand-left-outline', background: identityColors.courseCover, color: colors.primary },
  idea: { icon: 'bulb-outline', background: identityColors.amberPanel, color: identityColors.amberText },
  proposal: { icon: 'document-text-outline', background: identityColors.infoPanel, color: identityColors.infoText },
};
const OTHER_TILE = { icon: 'receipt-outline' as IconName, background: colors.surfaceVariant, color: identityColors.sectionLabel };

type Tone = 'amber' | 'green' | 'blue' | 'red';
const PILLS: Record<Tone, { background: string; text: string }> = {
  amber: { background: identityColors.amberPanel, text: identityColors.amberText },
  green: { background: colors.successBackground, text: colors.successText },
  blue: { background: identityColors.infoPanel, text: identityColors.infoText },
  red: { background: identityColors.dangerPanel, text: identityColors.replyText },
};

/** Figma's pill colours: amber while waiting, green when received or done, blue while open, red when refused. */
function tone(state: string): Tone {
  if (/declined|reject|unable|not_taken|cancel/.test(state)) return 'red';
  if (/pending|awaiting|submitted|offered|in_review|needs|returned|^gn$/.test(state)) return 'amber';
  if (/verified|approved|confirmed|completed|done|published|resolved|attended|going|received/.test(state)) return 'green';
  return 'blue';
}

/**
 * P04 My activity: every receipt for what the member asked for or took part in, newest first, grouped by
 * month. All / Reports / Events chips and a search on the reference or title. Figma's "Payments" chip and
 * "Export my activity" are not shown: the activity feed holds no payments and has no export yet.
 */
export default function ActivityScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const activity = useApiQuery(() => api().listMyActivity({ limit: 100 }));
  useReloadOnFocus(activity.reload);
  const [filter, setFilter] = useState<Filter>('all');
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));
  const locale = language === 'ta' ? 'ta-LK' : 'en-GB';
  const monthFormat = useMemo(() => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }), [locale]);
  const dayFormat = useMemo(() => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }), [locale]);

  const pick = (items: ActivityItem[]) => {
    const needle = query.trim().toLowerCase();
    return items.filter(
      (item) =>
        (filter === 'all' || (filter === 'reports' ? item.kind === 'issue_report' : item.kind === 'event')) &&
        (!needle || item.reference.toLowerCase().includes(needle) || (item.title ?? '').toLowerCase().includes(needle)),
    );
  };

  return (
    <StepScreen
      title={t('m.profile.myActivity')}
      subtitle={t('m.profile.allReceipts')}
      steps={0}
      current={0}
      panelTop={57}
      gap={20}
      onBack={back}
      onRefresh={activity.reload}
      refreshing={activity.loading && activity.data !== undefined}
      action={<HeaderTile icon="search" label={t('m.profile.searchActivity')} onPress={() => setSearching(!searching)} dot={query !== ''} />}>
      {searching ? <FigmaSearch value={search} onChangeText={setSearch} onSubmit={() => setQuery(search)} placeholder={t('m.profile.searchActivity')} /> : null}
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.profile.myActivity')}>
        <Chip label={t('m.profile.filterAll')} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label={t('m.profile.filterReports')} selected={filter === 'reports'} onPress={() => setFilter('reports')} />
        <Chip label={t('m.profile.filterEvents')} selected={filter === 'events'} onPress={() => setFilter('events')} />
      </View>
      <QueryView query={activity}>
        {(items) => {
          const shown = pick(items);
          if (shown.length === 0) {
            return (
              <Label size={15} color={colors.textMuted}>
                {t('m.profile.activityEmpty')}
              </Label>
            );
          }
          const months: { label: string; items: ActivityItem[] }[] = [];
          for (const item of shown) {
            const label = monthFormat.format(new Date(item.at));
            const last = months[months.length - 1];
            if (last?.label === label) last.items.push(item);
            else months.push({ label, items: [item] });
          }
          return months.map((month) => (
            <View key={month.label} style={styles.month}>
              <Label size={15} weight={700} color={colors.primary} header>
                {month.label}
              </Label>
              <Card style={styles.list}>
                {month.items.map((item, index) => (
                  <Fragment key={`${item.kind}-${item.reference}-${item.at}`}>
                    {index > 0 ? <Divider /> : null}
                    <ActivityRow item={item} day={dayFormat.format(new Date(item.at))} />
                  </Fragment>
                ))}
              </Card>
            </View>
          ));
        }}
      </QueryView>
    </StepScreen>
  );
}

function ActivityRow({ item, day }: { item: ActivityItem; day: string }) {
  const { t } = useTranslation();
  const open = opener(item.kind, item.targetId);
  const tile = TILES[item.kind] ?? OTHER_TILE;
  const pill = PILLS[tone(item.state)];
  const status = t(stateKey(item.kind, item.state), { defaultValue: item.state.replace(/_/g, ' ') });
  const detail = [item.title ?? t(`m.profile.activity_${item.kind}`), day].join(' · ');
  return (
    <Pressable
      onPress={open}
      disabled={!open}
      accessibilityRole={open ? 'link' : 'text'}
      accessibilityLabel={`${item.reference}, ${detail}, ${status}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={[styles.tile, { backgroundColor: tile.background }]} accessible={false}>
        <Ionicons name={tile.icon} size={px(20)} color={tile.color} />
      </View>
      <View style={styles.flex}>
        <Label size={15} weight={500} color={identityColors.black}>
          {item.reference}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {detail}
        </Label>
      </View>
      <View style={[styles.pill, { backgroundColor: pill.background }]}>
        <Label size={13} weight={600} color={pill.text}>
          {status}
        </Label>
      </View>
    </Pressable>
  );
}

/** P04's 42 px filter chip, as on G01: white with a grey edge, red with white words when chosen. */
function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      aria-checked={selected}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}>
      <Label size={15} weight={600} color={selected ? colors.onPrimary : identityColors.black}>
        {label}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 8 },
  chip: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14.5, borderWidth: 1, borderColor: identityColors.chipEdge, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary, paddingHorizontal: 24 },
  month: { gap: 14 },
  list: { paddingHorizontal: 10, paddingVertical: 10, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 55 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pill: { height: 24, borderRadius: 10, paddingHorizontal: 12, justifyContent: 'center', maxWidth: 130 },
});

