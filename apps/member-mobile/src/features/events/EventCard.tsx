import type { EventSummary } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatTime, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Label, Pill, type PillTone } from '@/features/identity/parts';

import { EventDateBadge } from './EventDateBadge';

/**
 * The pill an event shows (E01, E06): the member's own answer, "Reply" while an upcoming event is
 * still open to them, or why it cannot be answered.
 */
export function eventStatus(event: EventSummary, t: TFunction, past = false): { tone: PillTone; label: string; tick?: boolean } | null {
  if (event.state === 'cancelled') return { tone: 'red', label: t('m.events.cancelled') };
  if (event.myResponse === 'going') return { tone: 'green', label: t('m.events.going'), tick: true };
  if (event.myResponse === 'waitlisted') return { tone: 'amber', label: t('m.events.waitlisted') };
  if (event.myResponse === 'maybe') return { tone: 'amber', label: t('m.events.maybe') };
  if (event.myResponse === 'declined') return { tone: 'grey', label: t('m.events.declined') };
  if (past) return null;
  if (event.placesLeft === 0) return { tone: 'grey', label: t('m.events.full') };
  return { tone: 'red', label: t('m.events.reply') };
}

/** "Sat 4:00 PM · Community hall" over "12 places left": E01's two grey lines. */
function useEventLines(event: EventSummary): string {
  const { t } = useTranslation();
  const language = useLanguage();
  const day = new Date(event.startsAt).toLocaleDateString(language === 'ta' ? 'ta-LK' : 'en-GB', { weekday: 'short' });
  const first = `${day} ${formatTime(event.startsAt, language)} · ${event.venue}`;
  const places = event.placesLeft !== null && event.placesLeft > 0 ? t('m.events.placesLeft', { count: event.placesLeft }) : null;
  return places ? `${first}\n${places}` : first;
}

/**
 * Figma E01's event card: white with 15 px corners and no edge. The first upcoming event is shown
 * large, with the 113 px soft-red cover and its pill on it; the rest are rows with the pill on the right.
 */
export function EventCard({ event, featured = false, past = false }: { event: EventSummary; featured?: boolean; past?: boolean }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const title = localized(event.titleEn, event.titleTa);
  const status = eventStatus(event, t, past);
  const lines = useEventLines(event);
  const open = () => router.push({ pathname: '/events/[id]', params: { id: event.id } });

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={status ? `${title}, ${status.label}` : title}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {featured ? (
        <View style={styles.cover} accessible={false}>
          {status ? <Pill tone={status.tone} label={status.label} tick={status.tick} /> : null}
        </View>
      ) : null}
      <View style={styles.row}>
        <EventDateBadge iso={event.startsAt} />
        <View style={[styles.text, featured && styles.textFeatured]}>
          <View style={styles.titleRow}>
            <View style={styles.flex}>
              <Label size={15} weight={700} color={identityColors.black}>
                {title}
              </Label>
            </View>
            {!featured && status ? <Pill tone={status.tone} label={status.label} tick={status.tick} /> : null}
          </View>
          <Label size={13} color={colors.textMuted}>
            {lines}
          </Label>
        </View>
      </View>
    </Pressable>
  );
}

const styles = figmaStyles({
  card: { backgroundColor: colors.card, borderRadius: 15, padding: 10, gap: 14 },
  pressed: { opacity: 0.85 },
  // The soft-red cover of the first event; its pill sits 19 px in and 11 px down.
  cover: { height: 113, borderRadius: 15, backgroundColor: homeColors.eventCover, paddingLeft: 19, paddingTop: 11 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 17 },
  text: { flex: 1, minWidth: 0, gap: 6, paddingTop: 1 },
  textFeatured: { paddingLeft: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  flex: { flex: 1, minWidth: 0 },
});
