import type { PromiseStatus, PromiseSummary, PromiseTheme } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FilterChip } from '@/components/FilterChip';
import { RedHeader } from '@/components/RedHeader';
import { useMyAreaKeys } from '@/features/area/useMyAreaKeys';
import { Label } from '@/features/identity/parts';
import { FigmaSelect } from '@/features/profile/parts';
import { PROMISE_THEMES } from '@/features/promises/labels';
import { PromiseCard } from '@/features/promises/PromiseCard';
import { api } from '@/lib/api';

type Show = 'all' | 'area' | 'delayed' | 'kept';

const DELAYED: readonly PromiseStatus[] = ['delayed', 'blocked'];

/**
 * M18 Promise tracker: every published promise, open to everyone (FR-PRM-007), with the counts for
 * all, kept, ongoing and delayed, and All / My area / Delayed / Kept chips. My area is the member's
 * district, so promises for any part of it show. The theme drop-down keeps FR-PRM-007's theme
 * filter, which Figma does not draw. Withdrawn promises stay listed.
 */
export default function PromisesScreen() {
  const { t } = useTranslation();
  const district = useMyAreaKeys().find((area) => area.level === 'district');
  const [show, setShow] = useState<Show>('all');
  const [theme, setTheme] = useState<PromiseTheme | 'all'>('all');
  const areaKey = show === 'area' ? district?.key : undefined;
  const promises = useApiQuery(
    () => api().listPromises({ area: areaKey, theme: theme === 'all' ? undefined : theme }),
    [areaKey, theme],
  );
  useReloadOnFocus(promises.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));

  const shown = (items: PromiseSummary[]) => {
    if (show === 'delayed') return items.filter((item) => DELAYED.includes(item.status));
    if (show === 'kept') return items.filter((item) => item.status === 'completed');
    return items;
  };

  return (
    <View style={styles.page}>
      <RedHeader title={t('m.promises.trackerTitle')} onBack={back} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={promises.loading && promises.data !== undefined} onRefresh={promises.reload} />}>
        <FeatureQueryView feature="promises" query={promises}>
          {(items) => {
            const list = shown(items);
            return (
              <>
                <View style={styles.counts}>
                  <Count value={items.length} label={t('m.promises.all')} />
                  <Count value={items.filter((item) => item.status === 'completed').length} label={t('m.promises.kept')} />
                  <Count value={items.filter((item) => item.status === 'in_progress').length} label={t('m.promises.ongoing')} />
                  <Count value={items.filter((item) => DELAYED.includes(item.status)).length} label={t('m.promises.delayed')} red />
                </View>
                <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.promises.trackerTitle')}>
                  <FilterChip label={t('m.promises.all')} selected={show === 'all'} onPress={() => setShow('all')} />
                  {district ? <FilterChip label={t('m.promises.myArea')} selected={show === 'area'} onPress={() => setShow('area')} /> : null}
                  <FilterChip label={t('m.promises.delayed')} selected={show === 'delayed'} onPress={() => setShow('delayed')} />
                  <FilterChip label={t('m.promises.kept')} selected={show === 'kept'} onPress={() => setShow('kept')} />
                </View>
                <FigmaSelect
                  label={t('m.promises.filterTheme')}
                  selected={theme}
                  onSelect={setTheme}
                  options={[
                    { key: 'all' as const, label: t('m.promises.allThemes') },
                    ...PROMISE_THEMES.map((key) => ({ key, label: t(`m.promises.theme_${key}`) })),
                  ]}
                />
                {list.length === 0 ? (
                  <Label size={15} color={colors.textMuted}>
                    {t('m.promises.none')}
                  </Label>
                ) : (
                  list.map((promise) => <PromiseCard key={promise.id} promise={promise} />)
                )}
              </>
            );
          }}
        </FeatureQueryView>
      </ScrollView>
    </View>
  );
}

/** One of M18's four count tiles; the Delayed count is red. */
function Count({ value, label, red = false }: { value: number; label: string; red?: boolean }) {
  return (
    <View style={styles.count} accessible accessibilityLabel={`${label}: ${value}`}>
      <Label size={20} weight={700} color={red && value > 0 ? colors.primary : identityColors.black}>
        {String(value)}
      </Label>
      <Label size={12} color={colors.textMuted}>
        {label}
      </Label>
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  scroll: { flex: 1 },
  body: { paddingHorizontal: 30, paddingTop: 57, paddingBottom: 40, gap: 17 },
  counts: { flexDirection: 'row', gap: 13 },
  count: {
    flex: 1,
    minHeight: 72,
    justifyContent: 'center',
    paddingHorizontal: 11,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.chipEdge,
    backgroundColor: colors.card,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 8 },
});
