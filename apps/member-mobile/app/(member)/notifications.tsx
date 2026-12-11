import Ionicons from '@expo/vector-icons/Ionicons';
import type { NotificationItem } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import {
  formatDate,
  formatDateTime,
  Notice,
  useApiAction,
  useApiQuery,
  useLanguage,
  useLocalized,
  figmaStyles,
  px,
} from '@my-people/mobile-ui';

import { PanelTabs } from '@/components/PanelTabs';
import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { SectionTitle } from '@/features/home/SectionTitle';
import { Card, Divider, Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

type View_ = 'all' | 'action_needed';

/** Where a notice opens (BR-027); a notice about something with no screen yet opens nothing. */
function targetRoute(item: NotificationItem): Href | null {
  switch (item.targetKind) {
    case 'identity_review':
    case 'appeal':
      return '/verify';
    case 'event':
      return item.targetId ? { pathname: '/events/[id]', params: { id: item.targetId } } : '/events';
    case 'membership':
      return '/card';
    case 'area_change':
      return '/profile/area';
    case 'privacy_request':
      return '/profile/privacy';
    case 'security_alert':
      return '/profile/security-alerts';
    case 'assistant_handover':
      return '/assistant/help';
    case 'removal_request':
      return '/gallery';
    case 'issue':
      return item.targetId ? { pathname: '/issues/[id]', params: { id: item.targetId } } : '/issues';
    case 'volunteer_offer':
      return item.targetId ? { pathname: '/volunteer/assignment/[id]', params: { id: item.targetId } } : '/volunteer/assignments';
    case 'volunteer_contact':
      return '/staff/volunteers';
    case 'idea':
      return '/ideas';
    case 'proposal':
      return item.targetId
        ? { pathname: '/ideas/proposals/[id]', params: { id: item.targetId } }
        : '/ideas/proposals';
    case 'support_request':
      return item.targetId ? { pathname: '/support/[id]', params: { id: item.targetId } } : '/support';
    case 'townhall':
      return item.targetId ? { pathname: '/town-halls/[id]', params: { id: item.targetId } } : '/town-halls';
    case 'roster_assignment':
    case 'roster_shift':
      return '/volunteer/assignments';
    case 'misinfo_report':
      return '/official';
    case 'committee':
      return item.targetId ? { pathname: '/committees/[id]', params: { id: item.targetId } } : '/committees';
    case 'committee_applications':
    case 'committee_minutes':
      return item.targetId
        ? { pathname: '/committees/[id]/coordinate', params: { id: item.targetId } }
        : '/committees';
    case 'disaster_alert':
      return item.targetId ? { pathname: '/alerts/[id]', params: { id: item.targetId } } : '/alerts';
    case 'blood_request':
      return item.targetId ? { pathname: '/blood-donors/requests/[id]', params: { id: item.targetId } } : '/blood-donors';
    case 'guide_entry':
      return item.targetId ? { pathname: '/livelihood/[id]', params: { id: item.targetId } } : '/livelihood';
    case 'appointment':
      return item.targetId
        ? { pathname: '/representatives/appointments/[id]', params: { id: item.targetId } }
        : '/representatives/appointments';
    case 'appointment_calendar':
      return '/staff/appointments';
    case 'renewal':
      return '/renewal';
    case 'certificate':
      return item.targetId
        ? { pathname: '/renewal/certificate/[id]', params: { id: item.targetId } }
        : '/renewal/certificates';
    case 'assisted_verification':
      return '/verify/assisted';
    case 'assisted_session':
      return item.targetId
        ? { pathname: '/staff/assisted-verification/[id]', params: { id: item.targetId } }
        : '/staff/assisted-verification';
    default:
      return null;
  }
}

/** "Just now", "10 min ago", "2 hours ago" for today's notices; the date and time for older ones. */
function useWhen() {
  const { t } = useTranslation();
  const language = useLanguage();
  return (iso: string, today: boolean): string => {
    if (!today) return formatDateTime(iso, language);
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (minutes < 1) return t('m.inbox.justNow');
    if (minutes < 60) return t('m.inbox.minutesAgo', { count: minutes });
    return t('m.inbox.hoursAgo', { count: Math.floor(minutes / 60) });
  };
}

/**
 * H03: All or Action needed (with its count), then Today and Earlier in Figma's lined cards.
 * Reading never clears Action needed; doing the task does (FR-HOME-010).
 */
export default function NotificationsScreen() {
  const { t } = useTranslation();
  const [view, setView] = useState<View_>('all');
  const inbox = useApiQuery(() => api().getNotifications({ view, limit: 50 }), [view]);
  const readAll = useApiAction(async () => {
    await api().markAllNotificationsRead();
    inbox.reload();
  });
  const actionCount = inbox.data?.actionNeeded ?? 0;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const open = async (item: NotificationItem) => {
    if (!item.read) {
      await api().markNotificationRead(item.id).catch(() => undefined); // opening still works if this fails
    }
    const route = targetRoute(item);
    if (route) router.push(route);
    else inbox.reload();
  };

  return (
    <StepScreen title={t('m.inbox.title')} steps={0} current={0} panelTop={30} gap={20} onBack={back}>
      <PanelTabs
        label={t('m.inbox.title')}
        selected={view}
        onSelect={setView}
        tabWidth={156}
        gap={54}
        options={[
          { key: 'all', label: t('m.inbox.all') },
          { key: 'action_needed', label: actionCount > 0 ? t('m.inbox.actionNeededCount', { count: actionCount }) : t('m.inbox.actionNeeded') },
        ]}
      />
      {readAll.error ? <Notice tone="error">{t('m.inbox.markAllReadFailed')}</Notice> : null}
      <QueryView query={inbox}>
        {(data) => {
          if (data.items.length === 0) {
            return (
              <Card style={styles.empty}>
                <Label size={13} color={colors.textMuted}>
                  {view === 'all' ? t('m.inbox.empty') : t('m.inbox.emptyAction')}
                </Label>
              </Card>
            );
          }
          const todayKey = formatDate(new Date().toISOString(), 'en');
          const today = data.items.filter((item) => formatDate(item.createdAt, 'en') === todayKey);
          const earlier = data.items.filter((item) => formatDate(item.createdAt, 'en') !== todayKey);
          const groups = [
            { key: 'today', items: today },
            { key: 'earlier', items: earlier },
          ].filter((group) => group.items.length > 0);
          return (
            <View style={styles.groups}>
              {groups.map((group, index) => (
                <View key={group.key} style={styles.group}>
                  <SectionTitle
                    title={t(`m.inbox.${group.key}`)}
                    color={group.key === 'earlier' ? colors.primary : undefined}
                    action={index === 0 && data.unread > 0 ? t('m.inbox.markAllRead') : undefined}
                    onAction={() => {
                      if (!readAll.busy) void readAll.run();
                    }}
                  />
                  <NoticeList items={group.items} today={group.key === 'today'} onOpen={(item) => void open(item)} />
                </View>
              ))}
            </View>
          );
        }}
      </QueryView>
    </StepScreen>
  );
}

function NoticeList({ items, today, onOpen }: { items: NotificationItem[]; today: boolean; onOpen: (item: NotificationItem) => void }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const when = useWhen();
  return (
    <Card style={styles.list}>
      {items.map((item, index) => {
        const route = targetRoute(item);
        const title = localized(item.titleEn, item.titleTa);
        const detail = localized(item.bodyEn, item.bodyTa);
        const time = when(item.createdAt, today);
        const spoken = [
          !item.read ? t('m.inbox.unread') : null,
          title,
          detail,
          time,
          item.actionNeeded ? t('m.inbox.actionTag') : null,
          route ? t('m.inbox.opensDetail') : null,
        ].filter(Boolean);
        return (
          <Fragment key={item.id}>
            {index > 0 ? <Divider /> : null}
            <Pressable
              onPress={() => onOpen(item)}
              accessibilityRole="button"
              accessibilityLabel={spoken.join('. ')}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
              <View style={styles.tile} accessible={false}>
                <Ionicons name="checkmark" size={px(20)} color={colors.successText} />
              </View>
              <View style={styles.text}>
                {/* Figma draws every title medium and black; "unread" is still spoken first. */}
                <Label size={15} weight={500} color={identityColors.black}>
                  {title}
                </Label>
                <Label size={13} color={colors.textMuted}>
                  {detail}
                </Label>
                <Label size={13} color={colors.textMuted}>
                  {time}
                </Label>
              </View>
              {route ? <Ionicons name="chevron-forward" size={px(18)} color={colors.textSecondary} accessible={false} /> : null}
            </Pressable>
          </Fragment>
        );
      })}
    </Card>
  );
}

const styles = figmaStyles({
  groups: { gap: 20 },
  group: { gap: 16 },
  empty: { minHeight: 64, justifyContent: 'center', padding: 14 },
  list: { paddingTop: 19, paddingBottom: 10, paddingHorizontal: 10, gap: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  pressed: { opacity: 0.7 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: identityColors.acceptedTile },
  text: { flex: 1, minWidth: 0 },
});
