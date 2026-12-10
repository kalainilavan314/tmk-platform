import type { AlbumSummary } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FigmaSearch } from '@/components/FigmaSearch';
import { GalleryImage } from '@/components/GalleryImage';
import { QueryView } from '@/components/QueryView';
import { HeaderTile, StepScreen } from '@/components/StepScreen';
import { Label, Pill } from '@/features/identity/parts';
import { api } from '@/lib/api';

type Filter = 'all' | 'events' | 'year';

/** G01's 42 px choice chip: white with a grey edge, red with white words when chosen. */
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

/**
 * G01 Gallery: published albums, the newest large with its photo count on the cover, the rest in two
 * columns. Search, and All / Events / this year as chips; "My area" is not offered because albums
 * carry no area filter yet.
 */
export default function GalleryScreen() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();
  const [filter, setFilter] = useState<Filter>('all');
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const albums = useApiQuery(
    () => api().listAlbums({ category: filter === 'events' ? 'events' : undefined, q: query || undefined }),
    [filter, query],
  );
  useReloadOnFocus(albums.reload);

  return (
    <StepScreen
      title={t('m.gallery.title')}
      steps={0}
      current={0}
      gap={16}
      panelTop={56}
      action={<HeaderTile icon="search" label={t('m.gallery.search')} onPress={() => setSearching((open) => !open)} />}
      onRefresh={albums.reload}
      refreshing={albums.loading && albums.data !== undefined}>
      {searching ? (
        <FigmaSearch value={search} onChangeText={setSearch} onSubmit={() => setQuery(search.trim())} placeholder={t('m.gallery.search')} />
      ) : null}
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.gallery.title')}>
        <Chip label={t('m.gallery.all')} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label={t('m.gallery.events')} selected={filter === 'events'} onPress={() => setFilter('events')} />
        <Chip label={String(year)} selected={filter === 'year'} onPress={() => setFilter('year')} />
      </View>
      <QueryView query={albums}>
        {(all) => {
          const list = filter === 'year' ? all.filter((album) => new Date(album.albumDate).getFullYear() === year) : all;
          if (list.length === 0) {
            return (
              <Label size={15} color={colors.textMuted} align="center" style={styles.empty}>
                {t('m.gallery.empty')}
              </Label>
            );
          }
          const [first, ...rest] = list;
          return (
            <View style={styles.list} accessibilityRole="list">
              <AlbumCard album={first} featured />
              <View style={styles.grid}>
                {rest.map((album) => (
                  <AlbumCard key={album.id} album={album} />
                ))}
              </View>
            </View>
          );
        }}
      </QueryView>
    </StepScreen>
  );
}

/** G01's album card: white, 15 px corners, the cover with 15 px corners 10 px in, then the title and a grey line. */
function AlbumCard({ album, featured = false }: { album: AlbumSummary; featured?: boolean }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const title = localized(album.titleEn, album.titleTa);
  const count = t('m.gallery.photos', { count: album.photoCount });
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/gallery/[id]', params: { id: album.id } })}
      accessibilityRole="button"
      accessibilityHint={t('m.gallery.openAlbum')}
      accessibilityLabel={`${title}, ${count}`}
      style={({ pressed }) => [styles.card, !featured && styles.cardHalf, pressed && styles.pressed]}>
      <View style={[styles.cover, featured ? styles.coverWide : styles.coverHalf]}>
        {album.coverPhotoId ? <GalleryImage photoId={album.coverPhotoId} size="thumb" alt={title} style={StyleSheet.absoluteFill} /> : null}
        {featured ? (
          <View style={styles.pill}>
            <Pill tone="amber" label={count} />
          </View>
        ) : null}
      </View>
      <Label size={15} weight={700} color={identityColors.black}>
        {title}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {featured ? `${formatDate(album.albumDate, language)} · ${album.place}` : count}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  pressed: { opacity: 0.85 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 8 },
  chip: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14.5, borderWidth: 1, borderColor: identityColors.chipEdge, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  empty: { paddingVertical: 24 },
  list: { gap: 8 },
  // Figma: 20 px between the two columns, 8 px between rows.
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 8 },
  card: { backgroundColor: colors.card, borderRadius: 15, padding: 10, gap: 4 },
  cardHalf: { flexBasis: '45%', flexGrow: 1, maxWidth: '48%' },
  cover: { borderRadius: 15, overflow: 'hidden', backgroundColor: homeColors.eventCover, marginBottom: 12 },
  coverWide: { height: 143 },
  coverHalf: { aspectRatio: 157 / 105 },
  pill: { position: 'absolute', left: 12, top: 11 },
});
