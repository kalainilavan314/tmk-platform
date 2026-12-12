import { router } from 'expo-router';
import { BookOpen, CalendarDays, Check, ClipboardList, Flag, Hand, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Card, Header, Row, Screen, Txt, ZigZag } from '@/components/ui';
import { useT, type TKey } from '@/i18n';
import { colors } from '@/theme/tokens';

type M = { title: TKey; sub?: TKey; date?: string; icon: LucideIcon; done: boolean };

const items: M[] = [
  { title: 'milestones.identity', date: '28 Nov', icon: ShieldCheck, done: true },
  { title: 'milestones.profile', date: '29 Nov', icon: UserRound, done: true },
  { title: 'milestones.event', date: '30 Nov', icon: CalendarDays, done: true },
  { title: 'milestones.concern', date: '30 Nov', icon: Flag, done: true },
  { title: 'milestones.volunteer', sub: 'milestones.volunteerSub', icon: Hand, done: false },
  { title: 'milestones.course', sub: 'milestones.courseSub', icon: BookOpen, done: false },
  { title: 'milestones.survey', sub: 'milestones.surveySub', icon: ClipboardList, done: false },
];

/** C05 My progress — personal milestones, never a ranking (BRD PC-06). */
export default function Progress() {
  const { t } = useT();
  const done = items.filter((i) => i.done).length;
  return (
    <Screen
      padTop={24}
      header={
        <View>
          <Header tone="red" back title={t('card.progressTitle')} subtitle={t('card.progressSub')} />
          <View style={{ backgroundColor: colors.primary, paddingHorizontal: 30, paddingBottom: 14, gap: 12 }}>
            <Txt v="title" color={colors.white}>
              {t('card.milestones', { n: done, total: items.length })}
            </Txt>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.segment, overflow: 'hidden' }}>
              <View style={{ height: 6, width: `${(done / items.length) * 100}%`, backgroundColor: colors.gold }} />
            </View>
          </View>
          <ZigZag height={24} base={colors.canvas} />
        </View>
      }>
      <Card>
        {items.map((m, i) => (
          <Row
            key={m.title}
            icon={m.icon}
            tint={m.done ? 'amber' : 'grey'}
            title={t(m.title)}
            sub={m.sub ? t(m.sub) : t('card.earned', { date: m.date ?? '' })}
            last={i === items.length - 1}
            right={m.done ? <Check size={22} color={colors.green} strokeWidth={2.5} /> : undefined}
            onPress={m.done ? undefined : () => router.push('/community/soon')}
          />
        ))}
      </Card>
    </Screen>
  );
}
