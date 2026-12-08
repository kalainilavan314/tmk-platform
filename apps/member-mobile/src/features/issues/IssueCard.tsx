import type { IssueSummary } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { formatDayMonth, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';
import { useTimeAgo } from '@/lib/useTimeAgo';

import { IssueStatusPill } from './IssueStatusPill';
import { MEMBER_STAGES } from './labels';

/**
 * One issue as Figma H05 draws it: the status pill with the category on the right, the 16 px title,
 * the four-stage bar (red up to the current stage), then "Updated 2 days ago · 14 following". A
 * resolved or declined issue shows "Closed 20 Nov" instead of the bar. Opens H06, or H09 for the
 * member's own report.
 */
export function IssueCard({ issue }: { issue: IssueSummary }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const ago = useTimeAgo();
  const title = localized(issue.titleEn, issue.titleTa) || t('m.issues.untitled');
  const category = t(`m.issues.category_${issue.category}`);
  const closed = issue.status === 'resolved' || issue.status === 'declined';
  const meta = closed
    ? t('m.issues.closedOn', { date: formatDayMonth(issue.updatedAt, language) })
    : `${t('m.issues.updatedOn', { date: ago(issue.updatedAt) })} · ${t('m.issues.followingCount', { count: issue.followers })}`;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/issues/[id]', params: { id: issue.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${t(`m.issues.status_${issue.status}`)}. ${category}. ${t('m.issues.caseId')} ${issue.caseNumber}. ${meta}`}
      accessibilityHint={t('m.issues.opensIssue')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.top}>
        <IssueStatusPill status={issue.status} />
        <Label size={13} weight={500} color={colors.textMuted}>
          {category}
        </Label>
      </View>
      <View style={styles.body}>
        <View style={styles.titleBlock}>
          <Label size={16} weight={700} color={identityColors.black}>
            {title}
          </Label>
          {!closed ? (
            <View style={styles.bar}>
              {MEMBER_STAGES.map((stage) => (
                <View key={stage} style={[styles.segment, stage <= issue.stage && styles.segmentDone]} />
              ))}
            </View>
          ) : null}
        </View>
        <Label size={13} weight={500} color={colors.textMuted}>
          {meta}
        </Label>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Figma 61:1458: 129 tall, the 343 px content centred in it.
  card: {
    minHeight: 129,
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18.5,
    paddingVertical: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.cardEdgeStrong,
    backgroundColor: colors.card,
  },
  pressed: { opacity: 0.85 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  body: { gap: 11 },
  titleBlock: { gap: 9 },
  bar: { flexDirection: 'row', gap: 9 },
  segment: { flex: 1, height: 6, borderRadius: 20, backgroundColor: colors.border },
  segmentDone: { backgroundColor: colors.primary },
});
