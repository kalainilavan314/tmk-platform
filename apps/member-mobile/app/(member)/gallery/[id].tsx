import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Image, Pressable, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, px, useApiQuery, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { GalleryImage } from '@/components/GalleryImage';
import { QueryView } from '@/components/QueryView';
import { HeaderTile, StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

/**
 * G02 Album: its summary, a card with the publisher and the linked event, and the numbered photos in
 * Figma's three columns with 10 px corners.
 */
export default function AlbumScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const { id } = useLocalSearchParams<{ id: string }>();
  const album = useApiQuery(() => api().getAlbum(id), [id]);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/gallery'));
  const data = album.data;
  const title = data ? localized(data.titleEn, data.titleTa) : t('m.gallery.title');
  const share = () => {
    if (!data) return;
    void Share.share({ message: `${title}\n${data.place} · ${formatDate(data.albumDate, language)}` });
  };

  return (
    <StepScreen
      title={title}
      subtitle={data ? `${t('m.gallery.photos', { count: data.photoCount })} · ${formatDate(data.albumDate, language)}` : undefined}
      steps={0}
      current={0}
      gap={22}
      panelTop={30}
      onBack={back}
      action={data ? <HeaderTile icon="share-social-outline" label={t('m.common.share')} onPress={share} /> : undefined}
      onRefresh={album.reload}
      refreshing={album.loading && album.data !== undefined}>
      <QueryView query={album}>
        {(detail) => (
          <>
            {localized(detail.summaryEn, detail.summaryTa) ? (
              <Label size={13} color={identityColors.black}>
                {localized(detail.summaryEn, detail.summaryTa)}
              </Label>
            ) : null}
            <Card style={styles.card}>
              <View style={styles.row}>
                <Image source={require('../../../assets/brand/logo.png')} style={styles.logo} resizeMode="contain" accessible={false} />
                <View style={styles.flex}>
                  <Label size={15} weight={500} color={identityColors.black}>
                    {detail.publisher}
                  </Label>
                  <Label size={13} color={colors.textMuted}>
                    {t('m.gallery.publisher')}
                  </Label>
                </View>
              </View>
              {detail.eventId && detail.eventTitleEn ? (
                <>
                  <Divider />
                  <Pressable
                    onPress={() => router.push({ pathname: '/events/[id]', params: { id: detail.eventId as string } })}
                    accessibilityRole="link"
                    style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                    <View style={styles.tile} accessible={false}>
                      <Ionicons name="calendar-outline" size={px(20)} color={colors.primary} />
                    </View>
                    <View style={styles.flex}>
                      <Label size={15} weight={500} color={identityColors.black}>
                        {localized(detail.eventTitleEn, detail.eventTitleTa ?? '')}
                      </Label>
                      <Label size={13} color={colors.textMuted}>
                        {t('m.gallery.linkedEvent')}
                      </Label>
                    </View>
                    <Ionicons name="chevron-forward" size={px(18)} color={colors.textMuted} accessible={false} />
                  </Pressable>
                </>
              ) : null}
            </Card>
            <View style={styles.grid} accessibilityRole="list">
              {detail.photos.map((photo, index) => {
                const caption = localized(photo.captionEn, photo.captionTa);
                return (
                  <Pressable
                    key={photo.id}
                    onPress={() => router.push({ pathname: '/gallery/photo', params: { albumId: detail.id, index: String(index) } })}
                    accessibilityRole="button"
                    accessibilityHint={t('m.gallery.openPhoto')}
                    accessibilityLabel={`${t('m.gallery.photoOf', { n: photo.number, total: detail.photos.length })}. ${caption}`}
                    style={styles.photo}>
                    <GalleryImage photoId={photo.id} size="thumb" alt={caption} style={StyleSheet.absoluteFill} />
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </QueryView>
    </StepScreen>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  card: { paddingHorizontal: 10, paddingVertical: 18, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  logo: { width: 45, height: 45 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: identityColors.dropZone },
  // Figma: three photos a row, 115 × 99 with 10 px corners, 18 px apart across and 8 px down.
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 8 },
  photo: { flexBasis: '29%', flexGrow: 1, maxWidth: '31.5%', aspectRatio: 115 / 99, borderRadius: 10, overflow: 'hidden', backgroundColor: identityColors.courseCover },
});
