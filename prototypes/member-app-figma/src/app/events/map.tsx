import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ListFilter, MapPin } from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Header, IconButton, Placeholder, Txt } from '@/components/ui';
import { events } from '@/data/mock';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

const map = require('@/assets/brand/map-jaffna.png');

/**
 * E02 Events map — schematic, no GPS needed (BRD EVT).
 * The static map stands in until MapLibre with self-hosted tiles is wired up (BRD §15A.2).
 */
export default function EventsMap() {
  const insets = useSafeAreaInsets();
  const { t, l } = useT();
  const e = events[0];
  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <Header back title={t('events.mapTitle')} subtitle={t('events.mapSub')} right={<IconButton icon={ListFilter} label={t('events.filters')} onPress={() => router.push('/events/filters')} />} />
      <View style={{ flex: 1, borderTopWidth: 1, borderColor: colors.border }}>
        <Image source={map} style={{ position: 'absolute', inset: 0 }} contentFit="cover" accessibilityLabel="Jaffna map" />
        <View style={{ position: 'absolute', top: '32%', left: '28%' }} accessibilityLabel={l(e.title)}>
          <MapPin size={40} color={colors.white} fill={colors.primary} strokeWidth={1.5} />
        </View>
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 12) + 12, backgroundColor: colors.white, borderRadius: 15, padding: 16, gap: 12, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, elevation: 4 }}>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Placeholder height={100} style={{ width: 128 }} />
            <View style={{ flex: 1, gap: 4, paddingTop: 8 }}>
              <Txt v="bodyBold" color={colors.textBlack}>
                {l(e.title)}
              </Txt>
              <Txt v="small" color={colors.muted}>
                {l(e.date)} · {l(e.when).split(' ').slice(1).join(' ')}
                {'\n'}
                {e.distance} · {l(e.where)}
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 18 }}>
            <Button kind="secondary" flex label={t('events.directions')} />
            <Button flex label={t('events.viewEvent')} onPress={() => router.push(`/events/${e.id}`)} />
          </View>
        </View>
      </View>
    </View>
  );
}
