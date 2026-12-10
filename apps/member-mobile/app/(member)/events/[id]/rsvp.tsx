import Ionicons from '@expo/vector-icons/Ionicons';
import type { RsvpResponse } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, Notice, px, useApiAction, useApiQuery } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type IconName = ComponentProps<typeof Ionicons>['name'];

const CHOICES: { key: RsvpResponse; icon: IconName; tile: string; tint: string; hint: string }[] = [
  { key: 'going', icon: 'card-outline', tile: identityColors.choiceTileRed, tint: colors.primary, hint: 'm.events.goingHint' },
  { key: 'maybe', icon: 'globe-outline', tile: identityColors.infoPanel, tint: identityColors.infoText, hint: 'm.events.maybeHint' },
  { key: 'declined', icon: 'globe-outline', tile: identityColors.infoPanel, tint: identityColors.infoText, hint: 'm.events.declinedHint' },
];

/** E07's answer card: icon tile, bold answer over a grey line, and a radio; the chosen card has a 2 px red edge. */
function Choice({ choice, selected, onPress }: { choice: (typeof CHOICES)[number]; selected: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={`${t(`m.events.${choice.key}`)}, ${t(choice.hint)}`}
      accessibilityState={{ selected }}
      aria-checked={selected}
      style={({ pressed }) => [styles.choice, selected && styles.choiceOn, pressed && styles.pressed]}>
      <View style={[styles.tile, { backgroundColor: choice.tile }]} accessible={false}>
        <Ionicons name={choice.icon} size={px(21)} color={choice.tint} />
      </View>
      <View style={styles.flex}>
        <Label size={15} weight={700} color={identityColors.sectionLabel}>
          {t(`m.events.${choice.key}`)}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {t(choice.hint)}
        </Label>
      </View>
      <View style={[styles.radio, selected && styles.radioOn]} accessible={false}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
    </Pressable>
  );
}

/** E07 Your RSVP: the member's answer to one event. It is saved only when the server confirms it. */
export default function EventRsvpScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = useApiQuery(() => api().getEvent(id), [id]);
  const [choice, setChoice] = useState<RsvpResponse | null>(null);
  useEffect(() => {
    const current = event.data?.myResponse;
    if (current && choice === null) setChoice(current === 'waitlisted' ? 'going' : current);
  }, [event.data, choice]);
  const save = useApiAction(async () => {
    if (!choice) return;
    await api().respondToEvent(id, choice);
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/events/[id]', params: { id } });
  });
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/events/[id]', params: { id } }));

  return (
    <StepScreen
      title={t('m.events.rsvpTitle')}
      steps={0}
      current={0}
      gap={17}
      panelTop={45}
      onBack={back}
      footer={
        <Pressable
          onPress={() => void save.run()}
          disabled={!choice || save.busy}
          accessibilityRole="button"
          accessibilityState={{ disabled: !choice || save.busy }}
          style={({ pressed }) => [styles.button, (!choice || save.busy) && styles.buttonOff, pressed && styles.pressed]}>
          <Label size={18} weight={700} color={colors.onPrimary}>
            {save.busy ? t('m.common.saving') : t('m.events.saveReply')}
          </Label>
        </Pressable>
      }>
      <QueryView query={event}>
        {() => (
          <View style={styles.column}>
            <Label size={26} weight={700} header>
              {t('m.events.willYouAttend')}
            </Label>
            <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={t('m.events.willYouAttend')}>
              {CHOICES.map((item) => (
                <Choice key={item.key} choice={item} selected={choice === item.key} onPress={() => setChoice(item.key)} />
              ))}
            </View>
            {save.error ? <Notice tone="error">{`${errorMessage(t, save.error)} ${t('m.common.notSaved')}`}</Notice> : null}
            <View style={styles.note}>
              <Ionicons name="information-circle-outline" size={px(20)} color={colors.textMuted} accessible={false} />
              <Label size={13} color={colors.textMuted} style={styles.flex}>
                {t('m.events.canChange')}
              </Label>
            </View>
          </View>
        )}
      </QueryView>
    </StepScreen>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  column: { gap: 17 },
  choices: { gap: 17 },
  choice: {
    minHeight: 67,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 11,
    paddingVertical: 12,
    borderRadius: 14.5,
    borderWidth: 1,
    borderColor: identityColors.chipEdge,
    backgroundColor: colors.card,
  },
  choiceOn: { borderWidth: 2, borderColor: colors.primary },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: identityColors.radioRing, alignItems: 'center', justifyContent: 'center', marginRight: 9 },
  radioOn: { borderColor: colors.primary, borderWidth: 2 },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
  note: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderRadius: 10, backgroundColor: identityColors.notePanel, marginTop: 2 },
  button: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  buttonOff: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
});
