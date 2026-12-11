import type { GuideCategory } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiQuery, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FigmaSearch } from '@/components/FigmaSearch';
import { StepScreen } from '@/components/StepScreen';
import { IconTile, Label, Panel } from '@/features/identity/parts';
import { CategoryTile, GuideEntryList } from '@/features/livelihood/GuideEntryCard';
import { GUIDE_CATEGORIES, isGuideCategory } from '@/features/livelihood/labels';
import { api } from '@/lib/api';

const ALL = 'all';
const SEARCH_PAUSE_MS = 400;

/**
 * M39 Livelihood and welfare guide: assistance programmes, scholarships, jobs, training, farming,
 * fishing, enterprise grants, courses and public-service contacts, searchable in Tamil or English
 * (FR-LIV-001). Only reviewed entries before their end date appear. The guide never says who
 * qualifies (FR-LIV-004): each entry sends people to the provider.
 */
export default function LivelihoodGuideScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ category?: string }>();
  const [category, setCategory] = useState<GuideCategory | typeof ALL>(isGuideCategory(params.category) ? params.category : ALL);
  const [typed, setTyped] = useState('');
  const [query, setQuery] = useState('');
  // Searching waits for a short pause in typing, so each letter does not start a request.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(typed.trim()), SEARCH_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [typed]);
  const entries = useApiQuery(
    () => api().searchGuide({ q: query || undefined, category: category === ALL ? undefined : category }),
    [query, category],
  );
  useReloadOnFocus(entries.reload);
  const filtered = query !== '' || category !== ALL;

  return (
    <StepScreen
      title={t('m.livelihood.title')}
      steps={0}
      current={0}
      panelTop={42}
      gap={18}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      onRefresh={entries.reload}
      refreshing={entries.loading && entries.data !== undefined}>
      <FigmaSearch value={typed} onChangeText={setTyped} onSubmit={() => setQuery(typed.trim())} placeholder={t('m.livelihood.search')} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tiles}>
        <View style={styles.tileRow} accessibilityRole="radiogroup" accessibilityLabel={t('m.livelihood.category')}>
          <CategoryChoice label={t('m.livelihood.all')} selected={category === ALL} onPress={() => setCategory(ALL)}>
            <IconTile icon="apps-outline" background={colors.surfaceVariant} color={identityColors.sectionLabel} size={24} />
          </CategoryChoice>
          {GUIDE_CATEGORIES.map((key) => (
            <CategoryChoice key={key} label={t(`m.livelihood.category_${key}`)} selected={category === key} onPress={() => setCategory(key)}>
              <CategoryTile category={key} size={24} />
            </CategoryChoice>
          ))}
        </View>
      </ScrollView>

      <FeatureQueryView feature="livelihood" query={entries}>
        {(items) => (
          <>
            <View style={styles.heading}>
              <Label size={15} weight={700} header>
                {t('m.livelihood.schemes')}
              </Label>
              <Label size={15} color={colors.textMuted} style={styles.count}>
                {t('m.livelihood.count', { count: items.length })}
              </Label>
            </View>
            {items.length === 0 ? (
              <Label size={13} color={colors.textMuted}>
                {filtered ? t('m.livelihood.noMatch') : t('m.livelihood.none')}
              </Label>
            ) : (
              <GuideEntryList entries={items} />
            )}
          </>
        )}
      </FeatureQueryView>
      <Panel tone="grey">{`${t('m.livelihood.checkEligibility')}. ${t('m.livelihood.disclaimerShort')}`}</Panel>
    </StepScreen>
  );
}

/** One of M39's category tiles: a tinted icon over a 13 px name, red and bold when chosen. */
function CategoryChoice({ label, selected, onPress, children }: { label: string; selected: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      aria-checked={selected}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
      <View style={[styles.tileFrame, selected && styles.tileOn]}>{children}</View>
      <Label size={13} weight={700} align="center" color={selected ? colors.primary : identityColors.black}>
        {label}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  tiles: { paddingRight: 8 },
  tileRow: { flexDirection: 'row', gap: 14 },
  tile: { width: 76, alignItems: 'center', gap: 6 },
  tileFrame: { borderRadius: 14, borderWidth: 2, borderColor: 'transparent', padding: 2 },
  tileOn: { borderColor: colors.primary },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  count: { textAlign: 'right' },
  pressed: { opacity: 0.75 },
});
