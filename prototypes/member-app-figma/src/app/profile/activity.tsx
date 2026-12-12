import { Banknote, CalendarDays, ClipboardCheck, Download, Flag, Search, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, Header, IconButton, Pill, Row, Screen, Txt, type Tint } from '@/components/ui';
import { activity } from '@/data/mock';
import { useT, type TKey } from '@/i18n';
import { colors } from '@/theme/tokens';

const kinds: Record<string, { label: TKey; icon: LucideIcon; tint: Tint }> = {
  contribution: { label: 'profile.contribution', icon: Banknote, tint: 'pink' },
  survey: { label: 'profile.survey', icon: ClipboardCheck, tint: 'amber' },
  concern: { label: 'profile.concern', icon: Flag, tint: 'blue' },
  attendance: { label: 'profile.attendance', icon: CalendarDays, tint: 'grey' },
  verification: { label: 'profile.verificationShort', icon: ShieldCheck, tint: 'green' },
};

const statuses: Record<string, { label: TKey; tint: 'green' | 'amber' | 'blue' | 'grey' }> = {
  pending: { label: 'profile.pending', tint: 'amber' },
  received: { label: 'profile.received', tint: 'green' },
  open: { label: 'profile.openStatus', tint: 'blue' },
  done: { label: 'profile.done', tint: 'green' },
  approved: { label: 'profile.approvedStatus', tint: 'green' },
};

/** P04 My activity — one ledger of every receipt. */
export default function Activity() {
  const { t, l, lang } = useT();
  const [f, setF] = useState<'all' | 'reports' | 'payments' | 'events'>('all');
  const list = activity.filter((a) => f === 'all' || a.filter === f);
  return (
    <Screen
      padTop={40}
      header={<Header back title={t('profile.activityTitle')} subtitle={t('profile.activityHeaderSub')} right={<IconButton icon={Search} label={t('events.search')} />} />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Chip label={t('gallery.all')} selected={f === 'all'} onPress={() => setF('all')} />
        <Chip label={t('profile.reports')} selected={f === 'reports'} onPress={() => setF('reports')} />
        <Chip label={t('profile.payments')} selected={f === 'payments'} onPress={() => setF('payments')} />
        <Chip label={t('events.title')} selected={f === 'events'} onPress={() => setF('events')} />
      </View>
      <Txt v="bodyBold" color={colors.primary}>
        {lang === 'ta' ? 'நவம்பர் 2026' : 'November 2026'}
      </Txt>
      <Card style={{ marginTop: -6 }}>
        {list.map((a, i) => {
          const k = kinds[a.kind];
          const st = statuses[a.status];
          return (
            <Row key={a.id} icon={k.icon} tint={k.tint} bold title={a.id} sub={`${t(k.label)} · ${l(a.sub)}`} last={i === list.length - 1} right={<Pill label={t(st.label)} tint={st.tint} />} />
          );
        })}
      </Card>
      <Button kind="secondary" icon={Download} label={t('profile.exportActivity')} />
    </Screen>
  );
}
