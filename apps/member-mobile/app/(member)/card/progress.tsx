import Ionicons from '@expo/vector-icons/Ionicons';
import type { ActivityItem, ProfileView } from '@my-people/api-client';
import { Fragment } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, px, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { RedHeader } from '@/components/RedHeader';
import { Card, Divider, Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

type Milestone = { key: string; title: string; done: boolean; at: string | null; hint: string };

/** The first activity of a kind (and state, when given), oldest first: the day the milestone was earned. */
function firstOf(items: ActivityItem[], kind: ActivityItem['kind'], state?: string): ActivityItem | undefined {
  return items
    .filter((item) => item.kind === kind && (state === undefined || item.state === state))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
}

/**
 * Figma C05's seven milestones, each earned from the member's own confirmed activity. There is no
 * score, rank or comparison with anyone else (FR-CARD-012).
 */
function milestones(items: ActivityItem[], profile: ProfileView | undefined, t: (key: string) => string): Milestone[] {
  const verified = firstOf(items, 'identity_review', 'verified');
  const concern = firstOf(items, 'issue_report');
  const attended = firstOf(items, 'event', 'attended');
  const volunteered = firstOf(items, 'volunteer_offer');
  const course = firstOf(items, 'course', 'completed');
  const survey = firstOf(items, 'survey_response');
  const profileDone = Boolean(profile?.gnName && profile.dateOfBirth && profile.gender);
  const of = (key: string, item: ActivityItem | undefined, hint: string): Milestone => ({
    key,
    title: t(`m.card.milestone_${key}`),
    done: item !== undefined,
    at: item?.at ?? null,
    hint: t(hint),
  });
  return [
    { ...of('verified', verified, 'm.card.hint_verified'), done: verified !== undefined || profile?.identityState === 'verified', at: verified?.at ?? profile?.verifiedAt ?? null },
    { key: 'profile', title: t('m.card.milestone_profile'), done: profileDone, at: null, hint: t('m.card.hint_profile') },
    of('concern', concern, 'm.card.hint_concern'),
    of('event', attended, 'm.card.hint_event'),
    of('volunteer', volunteered, 'm.card.hint_volunteer'),
    of('course', course, 'm.card.hint_course'),
    of('survey', survey, 'm.card.hint_survey'),
  ];
}

/** C05 My progress: the red header with "4 of 7 milestones", then the milestones, earned ones first. */
export default function CardProgressScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  // The API's largest page, so an older course or event is not left out by newer activity.
  const activity = useApiQuery(() => api().listMyActivity({ limit: 200 }));
  const profile = useApiQuery(() => api().getProfile());
  const list = activity.data ? milestones(activity.data, profile.data, t) : [];
  const earned = list.filter((item) => item.done);
  const ordered = [...earned, ...list.filter((item) => !item.done)];

  return (
    <View style={styles.page}>
      <RedHeader
        title={t('m.card.progressTitle')}
        subtitle={t('m.card.progressSubtitle')}
        headline={activity.data ? t('m.card.milestonesCount', { done: earned.length, total: list.length }) : undefined}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <QueryView query={activity}>
          {() => (
            <Card style={styles.card}>
              {ordered.map((item, index) => (
                <Fragment key={item.key}>
                  {index > 0 ? <Divider /> : null}
                  <View style={styles.row}>
                    <View style={[styles.tile, { backgroundColor: item.done ? homeColors.nextPanel : identityColors.tagGrey }]} accessible={false}>
                      <Ionicons
                        name={item.done ? 'ribbon' : 'ribbon-outline'}
                        size={px(20)}
                        color={item.done ? identityColors.progressGold : colors.textMuted}
                      />
                    </View>
                    <View style={styles.flex}>
                      <Label size={15} weight={500} color={identityColors.black}>
                        {item.title}
                      </Label>
                      <Label size={13} color={colors.textMuted}>
                        {item.done ? (item.at ? t('m.card.earnedOn', { date: formatDate(item.at, language) }) : t('m.card.earned')) : item.hint}
                      </Label>
                    </View>
                    {item.done ? <Ionicons name="checkmark-circle" size={px(22)} color={colors.success} accessibilityLabel={t('m.card.earned')} /> : null}
                  </View>
                </Fragment>
              ))}
            </Card>
          )}
        </QueryView>
      </ScrollView>
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 30, paddingTop: 30, paddingBottom: 32 },
  card: { width: '100%', maxWidth: 380, alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 20, gap: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
