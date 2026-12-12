import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ListFilter, Map, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { DateBadge, Header, IconButton, Pill, Screen, Segmented, Txt } from '@/components/ui';
import { tap } from '@/components/voice';
import { events, type EventItem } from '@/data/mock';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { colors, fontFamily } from '@/theme/tokens';

const photo = require('@/assets/brand/village-meeting.jpg');

/** E01 Events list. */
export default function Events() {
  const { t, l } = useT();
  const rsvps = useApp((s) => s.rsvps);
  const dataSaver = useApp((s) => s.dataSaver);
  const [tab, setTab] = useState<'up' | 'mine' | 'past'>('up');
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    let r = events;
    if (tab === 'mine') r = r.filter((e) => rsvps[e.id]);
    if (tab === 'past') r = [];
    if (q.trim()) r = r.filter((e) => (l(e.title) + l(e.where)).toLowerCase().includes(q.toLowerCase()));
    return r;
  }, [tab, q, rsvps, l]);

  return (
    <Screen
      tabbed
      padTop={48}
      header={
        <Header
          large
          title={t('events.title')}
          voice={t('voice.events')}
          right={
            <>
              <IconButton icon={Map} label={t('events.mapTitle')} onPress={() => router.push('/events/map')} />
              <IconButton icon={ListFilter} label={t('events.filters')} badge onPress={() => router.push('/events/filters')} />
            </>
          }
        />
      }>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 49, borderRadius: 9.5, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: 14 }}>
        <Search size={20} color={colors.placeholder} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t('events.search')}
          placeholderTextColor={colors.placeholder}
          accessibilityLabel={t('events.search')}
          style={{ flex: 1, fontFamily: fontFamily.latin.medium, fontSize: 15, color: colors.text, minHeight: 44 }}
        />
      </View>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'up', label: t('events.upcoming') },
          { value: 'mine', label: t('events.myRsvps') },
          { value: 'past', label: t('events.past') },
        ]}
      />
      {list.length === 0 && (
        <Txt v="body" color={colors.muted} align="center" style={{ marginTop: 24 }}>
          {t('events.empty')}
        </Txt>
      )}
      {list.map((e, i) => (
        <EventCard key={e.id} e={e} hero={i === 0 && tab === 'up'} showPhoto={!dataSaver} />
      ))}
    </Screen>
  );
}

export function StatusPill({ e }: { e: EventItem }) {
  const { t } = useT();
  const r = useApp((s) => s.rsvps[e.id]);
  if (r === 'going') return <Pill label={t('events.going')} icon />;
  if (r === 'maybe') return <Pill label={t('events.maybe')} tint="blue" />;
  if (r === 'declined') return <Pill label={t('events.declined')} tint="grey" />;
  if (e.status === 'review') return <Pill label={t('events.inReview')} tint="amber" />;
  return <Pill label={t('events.reply')} tint="pink" />;
}

function EventCard({ e, hero, showPhoto }: { e: EventItem; hero?: boolean; showPhoto: boolean }) {
  const { l } = useT();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${l(e.title)}, ${l(e.when)}, ${l(e.where)}`}
      onPress={() => {
        tap();
        router.push(`/events/${e.id}`);
      }}
      style={({ pressed }) => ({ backgroundColor: colors.white, borderRadius: 15, padding: 10, gap: 16, opacity: pressed ? 0.9 : 1 })}>
      {hero && (
        <View style={{ height: 113, borderRadius: 15, backgroundColor: colors.pink, overflow: 'hidden' }}>
          {showPhoto && <Image source={photo} style={{ position: 'absolute', inset: 0 }} contentFit="cover" />}
          <View style={{ padding: 11 }}>
            <StatusPill e={e} />
          </View>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <DateBadge month={l(e.month)} day={e.day} width={hero ? 132 : 120} />
        <View style={{ flex: 1, gap: 6, paddingRight: 4 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <Txt v="bodyBold" color={colors.textBlack} style={{ flex: 1 }}>
              {l(e.title)}
            </Txt>
            {!hero && <StatusPill e={e} />}
          </View>
          <Txt v="small" color={colors.muted}>
            {l(e.when)} · {l(e.where)}
            {e.extra ? `\n${l(e.extra)}` : ''}
          </Txt>
        </View>
      </View>
    </Pressable>
  );
}
