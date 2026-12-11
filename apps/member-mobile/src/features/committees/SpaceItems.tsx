import type { CommitteeItem } from '@my-people/api-client';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, formatDateTime, useLanguage } from '@my-people/mobile-ui';

import { Collapsible } from '@/components/Collapsible';
import { Card, Label, Pill } from '@/features/identity/parts';

import { deviceTime, meetingsWithMinutes } from './labels';

/** Announcements for this committee only (FR-COM-004), newest first. */
export function Announcements({ items }: { items: CommitteeItem[] }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const news = items.filter((item) => item.itemType === 'announcement');
  if (news.length === 0) return <Empty text={t('m.committees.noNews')} />;
  return (
    <View style={styles.list}>
      {news.map((item) => (
        <Card key={item.id} style={styles.card}>
          <Label size={15} weight={700}>{item.title}</Label>
          <Label size={12} color={colors.textMuted}>
            {t('m.committees.byOn', { name: item.authorName, date: formatDate(item.createdAt, language) })}
          </Label>
          <Label size={14}>{item.body}</Label>
        </Card>
      ))}
    </View>
  );
}

/**
 * Meetings with their approved minutes (FR-COM-005: members never see minutes before approval). In
 * a diaspora committee each time is also shown in the phone's own time zone (FR-DSP-002, 005).
 */
export function Meetings({ items, abroad }: { items: CommitteeItem[]; abroad: boolean }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const meetings = meetingsWithMinutes(items);
  if (meetings.length === 0) return <Empty text={t('m.committees.noMeetings')} />;
  return (
    <View style={styles.list}>
      {meetings.map(({ meeting, minutes }) => (
        <Card key={meeting.id} style={styles.card}>
          <Label size={15} weight={700}>{meeting.title}</Label>
          {meeting.startsAt ? (
            <Label size={13} color={colors.textMuted}>
              {t('m.committees.sriLankaTime', { time: formatDateTime(meeting.startsAt, language) })}
            </Label>
          ) : null}
          {abroad && meeting.startsAt ? (
            <Label size={13} color={colors.textMuted}>
              {t('m.committees.yourTime', { time: deviceTime(meeting.startsAt, language) })}
            </Label>
          ) : null}
          {meeting.place ? (
            <Label size={13} color={colors.textMuted}>
              {t('m.committees.place', { place: meeting.place })}
            </Label>
          ) : null}
          <Label size={14}>{meeting.body}</Label>
          <View style={styles.minutes}>
            <Label size={13} weight={700}>{t('m.committees.minutes')}</Label>
            {minutes.length === 0 ? (
              <Label size={13} color={colors.textMuted}>
                {t('m.committees.noMinutes')}
              </Label>
            ) : (
              minutes.map((item) => (
                <Collapsible key={item.id} title={item.title}>
                  <Label size={14}>{item.body}</Label>
                </Collapsible>
              ))
            )}
          </View>
        </Card>
      ))}
    </View>
  );
}

/** Documents the member's role may open (FR-COM-007); the server leaves out the others. */
export function Documents({ items }: { items: CommitteeItem[] }) {
  const { t } = useTranslation();
  const documents = items.filter((item) => item.itemType === 'document');
  if (documents.length === 0) return <Empty text={t('m.committees.noDocuments')} />;
  return (
    <Card style={styles.card}>
      {documents.map((item) => (
        <View key={item.id} style={styles.document}>
          <Collapsible title={item.title}>
            <View style={styles.documentBody}>
              {item.accessRoles.length < 3 ? (
                <Pill tone="grey" label={t('m.committees.restricted', {
                    roles: item.accessRoles.map((role) => t(`m.committees.role_${role}`)).join(', '),
                  })}
                />
              ) : null}
              <Label size={14}>{item.body}</Label>
            </View>
          </Collapsible>
        </View>
      ))}
    </Card>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <Label size={13} color={colors.textMuted}>
      {text}
    </Label>
  );
}

const styles = figmaStyles({
  list: { gap: 12 },
  card: { gap: 8, paddingHorizontal: 10, paddingVertical: 14 },
  minutes: { gap: 4, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 8 },
  document: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  documentBody: { gap: 8, paddingBottom: 12, alignItems: 'flex-start' },
});
