import { router, useLocalSearchParams } from 'expo-router';
import { CircleHelp, CircleX, IdCard, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Card, Header, IconTile, Note, Screen, ToggleRow, Txt, type Tint } from '@/components/ui';
import { tap } from '@/components/voice';
import { events } from '@/data/mock';
import { useT } from '@/i18n';
import { useApp, type Rsvp } from '@/store/app';
import { colors } from '@/theme/tokens';

/** E07 Your RSVP: Going / Maybe / Declined, reminder and accessibility need. */
export default function RsvpScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useT();
  const current = useApp((s) => s.rsvps[id]);
  const remindSaved = useApp((s) => s.remind[id]);
  const setRsvp = useApp((s) => s.setRsvp);
  const [choice, setChoice] = useState<Rsvp>(current ?? 'going');
  const [remind, setRemind] = useState(remindSaved ?? true);
  const [access, setAccess] = useState(false);
  const e = events.find((x) => x.id === id) ?? events[0];

  const opts: { v: Rsvp; title: string; sub: string; icon: LucideIcon; tint: Tint }[] = [
    { v: 'going', title: t('events.going'), sub: t('events.goingSub'), icon: IdCard, tint: 'pink' },
    { v: 'maybe', title: t('events.maybe'), sub: t('events.maybeSub'), icon: CircleHelp, tint: 'blue' },
    { v: 'declined', title: t('events.declined'), sub: t('events.declinedSub'), icon: CircleX, tint: 'blue' },
  ];

  const save = () => {
    tap('success');
    setRsvp(e.id, choice, remind);
    if (choice === 'going') router.replace(`/events/pass/${e.id}`);
    else router.back();
  };

  return (
    <Screen padTop={56} header={<Header back title={t('events.rsvpTitle')} subtitle={t('events.rsvpSub')} />} footer={<Button label={t('events.saveReply')} onPress={save} />}>
      <Txt v="display" accessibilityRole="header">
        {t('events.willYouAttend')}
      </Txt>
      <View accessibilityRole="radiogroup" style={{ gap: 17 }}>
        {opts.map((o) => {
          const on = choice === o.v;
          return (
            <Pressable
              key={o.v}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${o.title}. ${o.sub}`}
              onPress={() => {
                tap();
                setChoice(o.v);
              }}
              style={{ minHeight: 68, borderRadius: 14.5, borderWidth: on ? 2 : 1, borderColor: on ? colors.primary : colors.placeholder, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 11 }}>
              <IconTile icon={o.icon} tint={o.tint} />
              <View style={{ flex: 1 }}>
                <Txt v="bodyBold" color={colors.textStrong}>
                  {o.title}
                </Txt>
                <Txt v="small" color={colors.muted}>
                  {o.sub}
                </Txt>
              </View>
              <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: on ? colors.primary : colors.textStrong, alignItems: 'center', justifyContent: 'center', marginRight: 6 }}>
                {on && <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: colors.primary }} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Card style={{ paddingHorizontal: 2 }}>
        <ToggleRow title={t('events.remindMe')} sub={t('events.remindSub')} value={remind} onChange={setRemind} />
        <ToggleRow title={t('events.accessNeed')} sub={t('events.accessNeedSub')} value={access} onChange={setAccess} last />
      </Card>
      <Note>{t('events.changeUntil')}</Note>
    </Screen>
  );
}
