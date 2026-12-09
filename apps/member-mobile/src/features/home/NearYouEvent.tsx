import Ionicons from '@expo/vector-icons/Ionicons';
import type { EventSummary } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors } from '@my-people/design-tokens/mobile';
import { formatDate, formatTime, useLanguage, useLocalized, figmaStyles, px } from '@my-people/mobile-ui';

import { Label, Pill } from '@/features/identity/parts';

/**
 * H01's "Near you" card: the soft red cover with the member's answer as a pill (Going, Full,
 * Cancelled), the event's title, then its day, time and place, and a red arrow. The whole card
 * opens the event.
 */
export function NearYouEvent({ event }: { event: EventSummary }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const title = localized(event.titleEn, event.titleTa);
  const when = [formatDate(event.startsAt, language), formatTime(event.startsAt, language), event.venue].join(' · ');
  const status =
    event.state === 'cancelled'
      ? { tone: 'amber' as const, label: t('m.events.cancelled') }
      : event.myResponse === 'going'
        ? { tone: 'green' as const, label: t('m.events.going') }
        : event.myResponse === 'waitlisted'
          ? { tone: 'amber' as const, label: t('m.events.waitlisted') }
          : event.placesLeft === 0
            ? { tone: 'amber' as const, label: t('m.events.full') }
            : null;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/events/[id]', params: { id: event.id } })}
      accessibilityRole="button"
      accessibilityLabel={[title, when, status?.label].filter(Boolean).join('. ')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.cover} accessible={false}>
        <Ionicons name="calendar-outline" size={px(34)} color={colors.primaryLight} />
        {status ? (
          <View style={styles.pill}>
            <Pill tone={status.tone} label={status.label} />
          </View>
        ) : null}
      </View>
      <View style={styles.row}>
        <View style={styles.text}>
          <Label size={15} weight={700} color={colors.textSecondary}>
            {title}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {when}
          </Label>
        </View>
        <Ionicons name="chevron-forward" size={px(18)} color={colors.primary} accessible={false} />
      </View>
    </Pressable>
  );
}

const styles = figmaStyles({
  card: { gap: 9, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  pressed: { opacity: 0.85 },
  cover: { height: 113, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.eventCover },
  pill: { position: 'absolute', top: 11, left: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, minWidth: 0 },
});
