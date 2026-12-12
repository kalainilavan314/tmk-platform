import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, ChevronLeft, MapPin, Share2, UserRound, Accessibility } from 'lucide-react-native';
import { ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, IconButton, Pill, Txt, ZigZag, type Tint } from '@/components/ui';
import { events } from '@/data/mock';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { colors } from '@/theme/tokens';

const photo = require('@/assets/brand/village-meeting.jpg');

/** E06 Event detail: photo, kolam band, tags, info card, agenda, one primary action. */
export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { t, l } = useT();
  const rsvp = useApp((s) => s.rsvps[id]);
  const dataSaver = useApp((s) => s.dataSaver);
  const e = events.find((x) => x.id === id) ?? events[0];

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ height: 228, backgroundColor: colors.pink }}>
          {!dataSaver && <Image source={photo} style={{ position: 'absolute', inset: 0 }} contentFit="cover" />}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 32, paddingTop: Math.max(insets.top, 24) + 8 }}>
            <IconButton icon={ChevronLeft} label={t('common.back')} tone="white" onPress={() => router.back()} />
            <IconButton icon={Share2} label={t('common.share')} tone="white" onPress={() => Share.share({ message: `${l(e.title)} · ${l(e.date)} · ${l(e.where)}` })} />
          </View>
        </View>
        <ZigZag height={24} base={colors.canvas} />

        <View style={{ paddingHorizontal: 30, paddingTop: 36, gap: 16 }}>
          <View style={{ flexDirection: 'row', gap: 18 }}>
            <Pill label={l(e.tags[0])} />
            <Pill label={l(e.tags[1])} tint="grey" />
          </View>
          <Txt size={30} weight="bold" color={colors.text} accessibilityRole="header">
            {l(e.title)}
          </Txt>

          <Card style={{ paddingHorizontal: 23 }}>
            <InfoRow icon={CalendarDays} title={l(e.date)} sub={`${l(e.time)} · ${t('events.addToCalendar')}`} />
            <InfoRow icon={MapPin} title={l(e.where)} sub={`${e.distance} · ${t('events.directions')}`} />
            <InfoRow icon={Accessibility} title={t('events.access')} sub={l(e.access)} />
            <InfoRow icon={UserRound} title={t('events.organiser')} sub={`${l(e.organiser)} · ${t('events.contact')}`} last />
          </Card>

          <Card style={{ paddingHorizontal: 10 }}>
            <Txt v="section" style={{ paddingTop: 14, paddingBottom: 4 }}>
              {t('events.agenda')}
            </Txt>
            {e.agenda.map((a, i) => (
              <View key={a.time} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
                <Txt size={18} weight="regular" color={colors.muted}>
                  {a.time}
                </Txt>
                <Txt v="section">{l(a.item)}</Txt>
              </View>
            ))}
          </Card>
        </View>
      </ScrollView>
      <View style={{ backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.border, paddingHorizontal: 30, paddingTop: 24, paddingBottom: Math.max(insets.bottom, 16) + 8, gap: 10 }}>
        {rsvp === 'going' ? (
          <Button label={t('events.showPass')} onPress={() => router.push(`/events/pass/${e.id}`)} />
        ) : (
          <Button label={t('events.reply')} onPress={() => router.push(`/events/rsvp/${e.id}`)} />
        )}
      </View>
    </View>
  );
}

function InfoRow({ icon: Icon, title, sub, last, tint = 'amber' }: { icon: typeof MapPin; title: string; sub: string; last?: boolean; tint?: Tint }) {
  return (
    <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center', paddingVertical: 16, borderBottomWidth: last ? 0 : 1, borderColor: colors.border }}>
      <View style={{ width: 39, height: 38, borderRadius: 10, backgroundColor: colors.amberBg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={22} color={colors.amberText} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt v="section">{title}</Txt>
        <Txt v="body" weight="regular" color={colors.muted}>
          {sub}
        </Txt>
      </View>
    </View>
  );
}
