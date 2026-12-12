import { router, useLocalSearchParams } from 'expo-router';
import { Lightbulb } from 'lucide-react-native';
import { View } from 'react-native';

import { useMaxBrightness } from '@/components/brightness';
import { QR } from '@/components/MemberCard';
import { Button, Header, Pill, Screen, Txt } from '@/components/ui';
import { events, me } from '@/data/mock';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/** E08 Event pass — QR scoped to one member and one event. */
export default function EventPass() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, l } = useT();
  const e = events.find((x) => x.id === id) ?? events[0];
  useMaxBrightness();

  return (
    <Screen
      bg={colors.primary}
      padTop={56}
      header={<Header tone="red" back title={t('events.passTitle')} subtitle={t('events.passSub')} />}
      footer={
        <View style={{ flexDirection: 'row', gap: 25 }}>
          <Button kind="secondary" flex label={t('events.saveOffline')} />
          <Button flex label={t('events.changeRsvp')} onPress={() => router.push(`/events/rsvp/${e.id}`)} />
        </View>
      }>
      <View style={{ backgroundColor: colors.white, borderRadius: 24.5, borderWidth: 1, borderColor: colors.goldLight, padding: 20, alignItems: 'center', gap: 8 }}>
        <View style={{ alignSelf: 'flex-start' }}>
          <Pill label={t('events.going')} icon />
        </View>
        <Txt v="title" color={colors.textBlack} align="center">
          {l(e.title)}
        </Txt>
        <Txt v="small" color={colors.placeholder} align="center">
          {l(e.date)} · {l(e.when).split(' ').slice(1).join(' ')} · {l(e.where)}
        </Txt>
        <View style={{ marginVertical: 12 }}>
          <QR value={`MP-EVT:${e.id}:${me.memberId}:EP-000000`} size={136} />
        </View>
        <Txt v="title" color={colors.textBlack} align="center">
          {l(me.name)}
        </Txt>
        <Txt v="small" color={colors.placeholder} align="center">
          {t('events.passValid', { id: 'EP-000000' })}
        </Txt>
      </View>
      <View style={{ backgroundColor: colors.primaryDeep, borderRadius: 10, minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18 }}>
        <Lightbulb size={22} color={colors.white} />
        <Txt v="small" color={colors.white} style={{ flex: 1 }}>
          {t('events.brightness')}
        </Txt>
      </View>
    </Screen>
  );
}
