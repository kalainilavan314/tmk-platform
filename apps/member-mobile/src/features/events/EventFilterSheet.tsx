import type { EventFilters } from '@my-people/api-client';
import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiQuery } from '@my-people/mobile-ui';

import { HeaderTile } from '@/components/StepScreen';
import { Label, TickRow } from '@/features/identity/parts';
import { api } from '@/lib/api';

export type AreaChoice = 'gn' | 'ds' | 'district' | 'all';
export type DateChoice = 'any' | 'today' | 'month' | 'next';

/** What E05 sets. "District" is the member's whole area (BR-057's default); "All" lifts the area. */
export type EventFilterState = { area: AreaChoice; date: DateChoice; type: string | null; replied: boolean };

export const DEFAULT_FILTERS: EventFilterState = { area: 'district', date: 'any', type: null, replied: false };

/** E05's type chips, in Figma's order, as the API's event types. Figma's "Sports" has no type yet. */
const TYPES = [
  { key: 'community_meeting', label: 'm.events.typeMeeting' },
  { key: 'training', label: 'm.events.typeTraining' },
  { key: 'cultural', label: 'm.events.typeCulture' },
  { key: 'service_day', label: 'm.events.typeServiceDay' },
] as const;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** The API query for a set of filters and the list's tab (Upcoming, My RSVPs, Past). */
export function filtersToQuery(filters: EventFilterState, tab: 'upcoming' | 'mine' | 'past', q: string): EventFilters {
  const now = new Date();
  let since: Date | undefined;
  let until: Date | undefined;
  if (filters.date === 'today') {
    since = startOfDay(now);
    until = new Date(since.getTime() + 24 * 60 * 60 * 1000);
  } else if (filters.date === 'month') {
    until = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  } else if (filters.date === 'next') {
    since = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    until = new Date(now.getFullYear(), now.getMonth() + 2, 1);
  }
  return {
    scope: filters.area === 'all' ? 'all' : 'mine',
    level: filters.area === 'gn' || filters.area === 'ds' ? filters.area : undefined,
    since: since?.toISOString(),
    until: until?.toISOString(),
    type: filters.type ?? undefined,
    replied: filters.replied || tab === 'mine' ? 'true' : undefined,
    period: tab === 'past' ? 'past' : undefined,
    q: q || undefined,
    limit: 200,
  };
}

export function filtersActive(filters: EventFilterState): boolean {
  return filters.area !== DEFAULT_FILTERS.area || filters.date !== 'any' || filters.type !== null || filters.replied;
}

/** E05's 42 px choice: white with a grey edge, red with white words when chosen. */
function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      aria-checked={selected}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}>
      <Label size={15} weight={600} color={selected ? colors.onPrimary : identityColors.black}>
        {label}
      </Label>
    </Pressable>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={title}>
      <Label size={15} weight={700} color={identityColors.sectionLabel}>
        {title}
      </Label>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

/**
 * E05 Filters: a sheet over the events list. The count on the main button comes from the API for
 * the choices as they stand, so it always matches what the list will show.
 */
export function EventFilterSheet({
  visible,
  value,
  tab,
  query,
  onApply,
  onClose,
}: {
  visible: boolean;
  value: EventFilterState;
  tab: 'upcoming' | 'mine' | 'past';
  query: string;
  onApply: (next: EventFilterState) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<EventFilterState>(value);
  useEffect(() => {
    if (visible) setDraft(value);
  }, [visible, value]);
  const preview = useApiQuery(() => (visible ? api().listEvents(filtersToQuery(draft, tab, query)) : Promise.resolve([])), [visible, draft, tab, query]);
  const count = preview.data?.length ?? 0;
  const set = (patch: Partial<EventFilterState>) => setDraft((current) => ({ ...current, ...patch }));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={styles.flex} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('m.common.close')} />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.handle} accessible={false} />
          <View style={styles.titleRow}>
            <Label size={22} weight={700} header>
              {t('m.events.filters')}
            </Label>
            <HeaderTile icon="close" label={t('m.common.close')} onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            <Group title={t('m.events.filterArea')}>
              {(['gn', 'ds', 'district', 'all'] as const).map((key) => (
                <Chip key={key} label={t(`m.events.area_${key}`)} selected={draft.area === key} onPress={() => set({ area: key })} />
              ))}
            </Group>
            <Group title={t('m.events.filterDate')}>
              {(['today', 'month', 'next'] as const).map((key) => (
                <Chip key={key} label={t(`m.events.date_${key}`)} selected={draft.date === key} onPress={() => set({ date: draft.date === key ? 'any' : key })} />
              ))}
            </Group>
            <Group title={t('m.events.filterType')}>
              {TYPES.map((type) => (
                <Chip key={type.key} label={t(type.label)} selected={draft.type === type.key} onPress={() => set({ type: draft.type === type.key ? null : type.key })} />
              ))}
            </Group>
            <TickRow checked={draft.replied} onChange={(replied) => set({ replied })} label={t('m.events.onlyReplied')} />
          </ScrollView>
          <View style={styles.buttons}>
            <Pressable
              onPress={() => setDraft(DEFAULT_FILTERS)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.clear, pressed && styles.pressed]}>
              <Label size={18} weight={700} color={identityColors.black}>
                {t('m.events.clearAll')}
              </Label>
            </Pressable>
            <Pressable
              onPress={() => onApply(draft)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.apply, pressed && styles.pressed]}>
              <Label size={18} weight={700} color={colors.onPrimary}>
                {t('m.events.showCount', { count })}
              </Label>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: { maxHeight: '80%', backgroundColor: colors.card, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 30, paddingBottom: 20 },
  handle: { alignSelf: 'center', width: 38, height: 6, borderRadius: 3, marginTop: 11, backgroundColor: identityColors.chipEdge },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 21 },
  body: { gap: 14, paddingTop: 10, paddingBottom: 18 },
  group: { gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 8 },
  chip: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 14.5, borderWidth: 1, borderColor: identityColors.chipEdge, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { opacity: 0.8 },
  buttons: { flexDirection: 'row', gap: 24, paddingTop: 8 },
  clear: { flex: 1, height: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  apply: { flex: 1, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
});

