import Ionicons from '@expo/vector-icons/Ionicons';
import type { EventDetail } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, type ComponentProps } from 'react';
import { Pressable, RefreshControl, ScrollView, Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, formatDateTime, formatSpan, Notice, px, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { HeaderTile } from '@/components/StepScreen';
import { ZigzagEdge } from '@/components/ZigzagEdge';
import { eventStatus } from '@/features/events/EventCard';
import { Card, Divider, Label, Pill } from '@/features/identity/parts';
import { api } from '@/lib/api';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** E06's amber detail rows: a 39 × 38 tile, a bold 15 px line and a grey 13 px line. */
function InfoRow({ icon, title, detail }: { icon: IconName; title: string; detail?: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoTile} accessible={false}>
        <Ionicons name={icon} size={px(21)} color={identityColors.amberText} />
      </View>
      <View style={styles.flex}>
        <Label size={15} weight={700}>
          {title}
        </Label>
        {detail ? (
          <Label size={13} color={colors.textMuted}>
            {detail}
          </Label>
        ) : null}
      </View>
    </View>
  );
}

/** "4:00 Welcome" lines become E06's agenda rows: the time in grey on the left, the item in bold on the right. */
function agendaRows(agenda: string): { time: string; item: string }[] {
  return agenda
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = /^(\d{1,2}[:.]\d{2}(?:\s?[AaPp][Mm])?)\s*[-–·]?\s*(.+)$/.exec(line);
      return match ? { time: match[1], item: match[2] } : { time: '', item: line };
    });
}

/** E06 Event detail: the event's cover, its type and the member's answer, the details card and the agenda. */
export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = useApiQuery(() => api().getEvent(id), [id]);
  useReloadOnFocus(event.reload);
  return (
    <View style={styles.page}>
      <QueryView query={event}>{(data) => <EventBody event={data} reload={event.reload} refreshing={event.loading} />}</QueryView>
    </View>
  );
}

function EventBody({ event, reload, refreshing }: { event: EventDetail; reload: () => void; refreshing: boolean }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const title = localized(event.titleEn, event.titleTa);
  const cancelled = event.state === 'cancelled';
  const over = new Date(event.endsAt).getTime() < Date.now();
  const status = eventStatus(event, t, over);
  const description = localized(event.descriptionEn, event.descriptionTa);
  const agenda = agendaRows(event.agenda);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/events'));
  const share = () =>
    void Share.share({ message: `${title}\n${formatDate(event.startsAt, language)} · ${formatSpan(event.startsAt, event.endsAt, language)}\n${event.venue}` });
  const going = event.myResponse === 'going';

  return (
    <>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={colors.primary} />}>
        <View style={styles.cover}>
          <SafeAreaView edges={['top']} style={styles.coverBar}>
            <HeaderTile icon="chevron-back" label={t('m.common.back')} onPress={back} />
            <HeaderTile icon="share-social-outline" label={t('m.common.share')} onPress={share} />
          </SafeAreaView>
        </View>
        <ZigzagEdge />

        <View style={styles.body}>
          <View style={styles.pills}>
            {status ? <Pill tone={status.tone} label={status.label} tick={status.tick} /> : null}
            <Pill tone="grey" label={t(`m.events.type_${event.eventType}`, { defaultValue: t('m.events.type_other') })} />
          </View>
          <Label size={30} weight={700} header>
            {title}
          </Label>

          {cancelled ? (
            <Notice tone="error" title={t('m.events.cancelled')}>
              {event.cancelReason ? t('m.events.cancelReason', { reason: event.cancelReason }) : undefined}
            </Notice>
          ) : null}
          {event.attendedAt ? <Pill tone="green" tick label={t('m.events.attended', { time: formatDateTime(event.attendedAt, language) })} /> : null}

          <Card style={styles.infoCard}>
            <InfoRow icon="calendar-outline" title={formatDate(event.startsAt, language)} detail={formatSpan(event.startsAt, event.endsAt, language)} />
            <Divider />
            <InfoRow icon="location-outline" title={event.venue} detail={event.meetingPoint || undefined} />
            {event.accessibility ? (
              <>
                <Divider />
                <InfoRow icon="accessibility-outline" title={t('m.events.access')} detail={event.accessibility} />
              </>
            ) : null}
            {event.contactRoute ? (
              <>
                <Divider />
                <InfoRow icon="person-outline" title={t('m.events.organiser')} detail={event.contactRoute} />
              </>
            ) : null}
            {event.placesLeft !== null ? (
              <>
                <Divider />
                <InfoRow icon="people-outline" title={event.placesLeft > 0 ? t('m.events.placesLeft', { count: event.placesLeft }) : t('m.events.full')} />
              </>
            ) : null}
          </Card>

          {description ? (
            <Label size={15} color={colors.textMuted}>
              {description}
            </Label>
          ) : null}

          {agenda.length > 0 ? (
            <Card style={styles.agenda}>
              <Label size={15} weight={700}>
                {t('m.events.agenda')}
              </Label>
              {agenda.map((row, index) => (
                <Fragment key={`${row.time}-${index}`}>
                  {index > 0 ? <Divider /> : null}
                  <View style={styles.agendaRow}>
                    {row.time ? (
                      <Label size={15} color={colors.textMuted}>
                        {row.time}
                      </Label>
                    ) : null}
                    <Label size={15} weight={700} align={row.time ? 'right' : undefined} style={styles.flex}>
                      {row.item}
                    </Label>
                  </View>
                </Fragment>
              ))}
            </Card>
          ) : null}
        </View>
      </ScrollView>

      {!cancelled && !over ? (
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          <Pressable
            onPress={() =>
              going
                ? router.push({ pathname: '/events/[id]/pass', params: { id: event.id } })
                : router.push({ pathname: '/events/[id]/rsvp', params: { id: event.id } })
            }
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
            <Label size={18} weight={700} color={colors.onPrimary}>
              {going ? t('m.events.showPass') : event.myResponse ? t('m.events.changeReply') : t('m.events.reply')}
            </Label>
          </Pressable>
        </SafeAreaView>
      ) : null}
    </>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 32 },
  // Figma's 250 px photo header; events carry no photo, so it keeps the soft-red cover E01 uses.
  cover: { minHeight: 228, backgroundColor: homeColors.eventCover },
  coverBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 30, paddingTop: 16 },
  body: { width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 30, paddingTop: 48, gap: 17 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  infoCard: { paddingHorizontal: 23, paddingVertical: 16, gap: 13 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  infoTile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: identityColors.amberPanel },
  agenda: { paddingHorizontal: 10, paddingVertical: 14, gap: 14 },
  agendaRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  footer: { backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 30, paddingTop: 30, paddingBottom: 18 },
  button: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, width: '100%', maxWidth: 382, alignSelf: 'center' },
  pressed: { opacity: 0.85 },
});
