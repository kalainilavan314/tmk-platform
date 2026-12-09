import Ionicons from '@expo/vector-icons/Ionicons';
import type { HomeView } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors } from '@my-people/design-tokens/mobile';
import { formatDate, useLanguage, useLocalized, figmaStyles, px } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

export type NextStep = NonNullable<HomeView['nextStep']>;
type IconName = ComponentProps<typeof Ionicons>['name'];

const ICONS: Record<NextStep['kind'], IconName> = {
  correct_identity: 'camera-outline',
  submit_identity: 'id-card-outline',
  event_soon: 'calendar-outline',
  confirm_recovery_number: 'phone-portrait-outline',
  complete_profile: 'person-outline',
};

export function nextStepRoute(step: NextStep): Href {
  switch (step.kind) {
    case 'correct_identity':
    case 'submit_identity':
      return '/verify';
    case 'event_soon':
      return step.eventId ? { pathname: '/events/[id]', params: { id: step.eventId } } : '/events';
    case 'confirm_recovery_number':
      return { pathname: '/profile/recovery-number', params: { from: 'home' } };
    case 'complete_profile':
      return '/profile/edit';
  }
}

/**
 * H01's "Your next step": a gold-edged cream card with the one step the server chose (BR-025), its
 * amber icon tile, a line of detail and the red action button ("RSVP" for an event).
 */
export function NextStepCard({ step }: { step: NextStep }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const open = () => router.push(nextStepRoute(step));
  const detail =
    step.kind === 'event_soon' && step.eventTitleEn
      ? [localized(step.eventTitleEn, step.eventTitleTa ?? ''), step.startsAt ? formatDate(step.startsAt, language) : null].filter(Boolean).join(' · ')
      : step.reviewRef ?? t(`m.home.nextDetail_${step.kind}`);
  const title = t(`m.home.nextTitle_${step.kind}`);

  return (
    <View style={styles.card}>
      <Label size={13} weight={700} color={homeColors.nextText}>
        {t('m.home.yourNextStep')}
      </Label>
      <View style={styles.row}>
        <View style={styles.tile} accessible={false}>
          <Ionicons name={ICONS[step.kind]} size={px(22)} color={homeColors.nextText} />
        </View>
        <View style={styles.text}>
          <Label size={15} weight={700} color={colors.textSecondary}>
            {title}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {detail}
          </Label>
        </View>
        <Pressable
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel={`${t(`m.home.nextAction_${step.kind}`)}: ${title}`}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <Label size={15} weight={700} color={colors.onPrimary}>
            {t(`m.home.nextAction_${step.kind}`)}
          </Label>
        </Pressable>
      </View>
    </View>
  );
}

const styles = figmaStyles({
  card: {
    minHeight: 110,
    gap: 12,
    padding: 12,
    paddingTop: 14,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: homeColors.nextEdge,
    backgroundColor: homeColors.nextPanel,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.nextTile },
  text: { flex: 1, minWidth: 0 },
  action: { minWidth: 69, height: 38, borderRadius: 10, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  pressed: { backgroundColor: colors.primaryDark },
});
