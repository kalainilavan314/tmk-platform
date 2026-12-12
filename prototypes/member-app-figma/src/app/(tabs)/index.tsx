import { router } from 'expo-router';
import { Bell, CalendarDays, HandHeart, HandCoins, Hand, House, IdCard, Lightbulb, Megaphone, Users, Volume2 } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Button, Card, DateBadge, IconButton, Pill, Row, Txt, ZigZag } from '@/components/ui';
import { speak, tap } from '@/components/voice';
import { events, me } from '@/data/mock';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { colors } from '@/theme/tokens';

/** H01 Home — active member. One next step, quick actions, nearby event. */
export default function Home() {
  const insets = useSafeAreaInsets();
  const { t, l, lang } = useT();
  const voiceGuide = useApp((s) => s.voiceGuide);
  const next = events[0];

  const quick = [
    { label: t('home.qCard'), icon: IdCard, bg: colors.primary, fg: colors.white, go: () => router.navigate('/(tabs)/card') },
    { label: t('home.qEvents'), icon: CalendarDays, bg: colors.amberBg, fg: colors.amberText, go: () => router.navigate('/(tabs)/events') },
    { label: t('home.qSupport'), icon: Hand, bg: colors.greenBg, fg: colors.green, go: () => router.push('/community/support') },
    { label: t('home.qFund'), icon: HandCoins, bg: colors.blueBg, fg: colors.blue, go: () => router.push('/community/soon?k=fund') },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ backgroundColor: colors.primary, paddingTop: Math.max(insets.top, 24) + 12, paddingHorizontal: 30, paddingBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Avatar initials={me.initials} size={64} />
            <View style={{ flex: 1 }}>
              <Txt v="bodySemi" color={colors.goldLight}>
                {t('home.hello')}
              </Txt>
              <Txt size={20} weight="bold" color={colors.white} numberOfLines={1}>
                {l(me.name)}
              </Txt>
              <Txt v="small" color={colors.white}>
                {me.memberId} · {l(me.area)}
              </Txt>
            </View>
            {voiceGuide && <IconButton icon={Volume2} label={t('common.listen')} tone="glass" onPress={() => speak(t('voice.home'), lang)} />}
            <IconButton icon={Bell} label={t('home.notifications')} tone="glass" badge />
          </View>
        </View>
        <ZigZag height={28} base={colors.canvas} />

        <View style={{ paddingHorizontal: 30, gap: 16, paddingTop: 8 }}>
          {/* One next step (BRD H01) */}
          <View style={{ backgroundColor: colors.white, borderRadius: 15, borderWidth: 2, borderColor: colors.gold, padding: 16, gap: 10 }}>
            <Pill label={t('home.nextStep')} tint="amber" />
            <Txt v="section">{t('home.nextStepTitle')}</Txt>
            <Txt v="small" color={colors.muted}>
              {t('home.nextStepBody')}
            </Txt>
            <Button label={t('home.reply')} onPress={() => router.push('/events/rsvp/youth-workshop')} />
          </View>

          <Txt v="bodyBold" color={colors.primary}>
            {t('home.quick')}
          </Txt>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {quick.map((q) => (
              <Pressable
                key={q.label}
                accessibilityRole="button"
                accessibilityLabel={q.label}
                onPress={() => {
                  tap();
                  q.go();
                }}
                style={({ pressed }) => ({ alignItems: 'center', gap: 8, width: 84, opacity: pressed ? 0.8 : 1 })}>
                <View style={{ width: 64, height: 60, borderRadius: 15, backgroundColor: q.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <q.icon size={28} color={q.fg} />
                </View>
                <Txt v="smallBold" align="center" numberOfLines={2}>
                  {q.label}
                </Txt>
              </Pressable>
            ))}
          </View>

          <Txt v="bodyBold" color={colors.primary}>
            {t('home.nearby')}
          </Txt>
          <Pressable accessibilityRole="button" onPress={() => router.push(`/events/${next.id}`)} style={{ backgroundColor: colors.white, borderRadius: 15, padding: 10, flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <DateBadge month={l(next.month)} day={next.day} width={96} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt v="bodyBold" color={colors.textBlack}>
                {l(next.title)}
              </Txt>
              <Txt v="small" color={colors.muted}>
                {l(next.when)} · {l(next.where)}
              </Txt>
              <Pill label={t('events.going')} icon />
            </View>
          </Pressable>

          <Txt v="bodyBold" color={colors.primary}>
            {t('home.community')}
          </Txt>
          <Card>
            <Row icon={HandHeart} tint="green" title={t('hub.support')} sub={t('hub.supportSub')} onPress={() => router.push('/community/support')} />
            <Row icon={House} tint="amber" title={t('hub.household')} sub={t('hub.householdSub')} onPress={() => router.push('/community/soon?k=household')} />
            <Row icon={Lightbulb} tint="blue" title={t('hub.ideas')} sub={t('hub.ideasSub')} onPress={() => router.push('/community/soon?k=ideas')} />
            <Row icon={Megaphone} tint="pink" title={t('hub.townhall')} sub={t('hub.townhallSub')} onPress={() => router.push('/community/soon?k=townhall')} />
            <Row icon={Users} tint="grey" title={t('hub.title')} sub={t('common.seeAll')} onPress={() => router.push('/community')} last />
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}
