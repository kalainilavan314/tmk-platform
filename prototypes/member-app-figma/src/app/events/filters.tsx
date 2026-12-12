import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Checkbox, Chip, IconButton, Txt } from '@/components/ui';
import { useT, type TKey } from '@/i18n';
import { colors } from '@/theme/tokens';

const groups: { key: string; label: TKey; options: TKey[] }[] = [
  { key: 'area', label: 'events.area', options: ['events.myGn', 'events.myDs', 'events.district', 'events.all'] },
  { key: 'date', label: 'events.date', options: ['events.today', 'events.thisMonth', 'events.nextMonth', 'events.pickDates'] },
  { key: 'part', label: 'events.participation', options: ['events.openToAll', 'events.members', 'events.volunteers', 'events.inviteOnly'] },
  { key: 'type', label: 'events.type', options: ['events.meeting', 'events.training', 'events.sports', 'events.culture', 'events.serviceDay'] },
];

const initial: Record<string, TKey> = { area: 'events.all', date: 'events.pickDates', part: 'events.inviteOnly' };

/** E05 Event filters — bottom sheet over a 50% scrim. */
export default function Filters() {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const [sel, setSel] = useState<Record<string, TKey | undefined>>(initial);
  const [replied, setReplied] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: colors.scrim, justifyContent: 'flex-end' }}>
      <Pressable style={{ flex: 1 }} onPress={() => router.back()} accessibilityLabel={t('common.close')} />
      <View style={{ backgroundColor: colors.white, borderTopLeftRadius: 45, borderTopRightRadius: 45, maxHeight: '88%' }}>
        <View style={{ alignSelf: 'center', width: 38, height: 6, borderRadius: 3, backgroundColor: colors.placeholder, marginTop: 13 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 30, paddingTop: 20 }}>
          <Txt v="title" accessibilityRole="header">
            {t('events.filters')}
          </Txt>
          <IconButton icon={X} label={t('common.close')} onPress={() => router.back()} />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 30, paddingTop: 8, paddingBottom: 16, gap: 14 }}>
          {groups.map((g) => (
            <View key={g.key} style={{ gap: 10 }}>
              <Txt v="bodyBold" color={colors.textStrong}>
                {t(g.label)}
              </Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, rowGap: 8 }}>
                {g.options.map((o) => (
                  <Chip key={o} label={t(o)} selected={sel[g.key] === o} onPress={() => setSel((s) => ({ ...s, [g.key]: s[g.key] === o ? undefined : o }))} />
                ))}
              </View>
            </View>
          ))}
          <Checkbox value={replied} onChange={setReplied} label={t('events.onlyReplied')} />
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 25, paddingHorizontal: 30, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 16) + 12 }}>
          <Button kind="secondary" flex label={t('events.clearAll')} onPress={() => { setSel({}); setReplied(false); }} />
          <Button flex label={t('events.showN', { n: 3 })} onPress={() => router.back()} />
        </View>
      </View>
    </View>
  );
}
