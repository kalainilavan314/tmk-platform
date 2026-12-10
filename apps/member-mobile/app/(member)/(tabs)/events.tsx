import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FigmaSearch } from '@/components/FigmaSearch';
import { PanelTabs } from '@/components/PanelTabs';
import { QueryView } from '@/components/QueryView';
import { HeaderTile, StepScreen } from '@/components/StepScreen';
import { EventCard } from '@/features/events/EventCard';
import { DEFAULT_FILTERS, EventFilterSheet, filtersActive, filtersToQuery, type EventFilterState } from '@/features/events/EventFilterSheet';
import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

type Tab = 'upcoming' | 'mine' | 'past';

/**
 * E01 Events: search, Upcoming / My RSVPs / Past, then the events as Figma's white cards (the next one
 * large). "My area" is only the default filter and never hides anything for good (BR-057); the list
 * needs no map or location permission.
 */
export default function EventsScreen() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<EventFilterState>(DEFAULT_FILTERS);
  const [sheet, setSheet] = useState(false);
  const events = useApiQuery(() => api().listEvents(filtersToQuery(filters, tab, query)), [filters, tab, query]);
  useReloadOnFocus(events.reload);

  return (
    <>
      <StepScreen
        title={t('m.events.title')}
        steps={0}
        current={0}
        gap={16}
        action={<HeaderTile icon="options-outline" label={t('m.events.filters')} onPress={() => setSheet(true)} dot={filtersActive(filters)} />}
        onRefresh={events.reload}
        refreshing={events.loading && events.data !== undefined}>
        <FigmaSearch value={search} onChangeText={setSearch} onSubmit={() => setQuery(search.trim())} placeholder={t('m.events.searchPlaces')} />
        <PanelTabs
          label={t('m.events.title')}
          selected={tab}
          onSelect={setTab}
          tabWidth={98}
          gap={40}
          options={[
            { key: 'upcoming', label: t('m.events.tabUpcoming') },
            { key: 'mine', label: t('m.events.tabMine') },
            { key: 'past', label: t('m.events.tabPast') },
          ]}
        />
        <QueryView query={events}>
          {(list) => (
            <View style={styles.list} accessibilityLiveRegion="polite">
              {list.length === 0 ? (
                <Label size={15} color={colors.textMuted} align="center" style={styles.empty}>
                  {filters.area === 'all' ? t('m.events.empty') : t('m.events.emptyMine')}
                </Label>
              ) : null}
              {list.map((event, index) => (
                <EventCard key={event.id} event={event} featured={tab === 'upcoming' && index === 0} past={tab === 'past'} />
              ))}
            </View>
          )}
        </QueryView>
      </StepScreen>
      <EventFilterSheet
        visible={sheet}
        value={filters}
        tab={tab}
        query={query}
        onClose={() => setSheet(false)}
        onApply={(next) => {
          setFilters(next);
          setSheet(false);
        }}
      />
    </>
  );
}

// Figma: 20 px between the tabs and the first card, 16 px between cards.
const styles = figmaStyles({
  list: { gap: 16, marginTop: 4 },
  empty: { paddingVertical: 24 },
});
