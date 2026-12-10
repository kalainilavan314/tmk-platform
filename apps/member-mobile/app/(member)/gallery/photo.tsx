import Ionicons from '@expo/vector-icons/Ionicons';
import type { RemovalReceipt, RemovalRequestInput } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, formatDateTime, Notice, px, TextField, useApiAction, useApiQuery, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { GalleryImage } from '@/components/GalleryImage';
import { QueryView } from '@/components/QueryView';
import { HeaderTile } from '@/components/StepScreen';
import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type Reason = RemovalRequestInput['reason'];

/**
 * G03 Photo viewer: one photo on Figma's dark page with "7 of 24", its caption and credit, Share and
 * Request removal. A removal request gets a receipt with its 24-hour answer time (FR-GAL-007).
 */
export default function PhotoScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const params = useLocalSearchParams<{ albumId: string; index: string }>();
  const [index, setIndex] = useState(Number(params.index ?? 0));
  const [removing, setRemoving] = useState(false);
  const album = useApiQuery(() => api().getAlbum(params.albumId), [params.albumId]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/gallery'));

  return (
    <View style={styles.page}>
      <QueryView query={album}>
        {(data) => {
          const photo = data.photos[Math.min(index, data.photos.length - 1)];
          if (!photo) return null;
          const caption = localized(photo.captionEn, photo.captionTa);
          const albumTitle = localized(data.titleEn, data.titleTa);
          const share = () => void Share.share({ message: `${albumTitle}${caption ? `\n${caption}` : ''}` });
          return (
            <>
              <SafeAreaView edges={['top']} style={styles.header}>
                <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t('m.common.close')} hitSlop={4} style={({ pressed }) => [styles.darkTile, pressed && styles.pressed]}>
                  <Ionicons name="close" size={px(22)} color={colors.onPrimary} />
                </Pressable>
                <View style={styles.titles}>
                  <Label size={22} weight={700} color={colors.onPrimary} align="center" header>
                    {t('m.gallery.photoOf', { n: photo.number, total: data.photos.length })}
                  </Label>
                  <Label size={13} color={identityColors.chipEdge} align="center">
                    {albumTitle}
                  </Label>
                </View>
                <View style={styles.darkTileSpace} />
              </SafeAreaView>

              <ScrollView contentContainerStyle={styles.scroll}>
                <View style={[styles.frame, { aspectRatio: Math.max(0.8, Math.min(1.5, photo.width / photo.height || 4 / 3)) }]}>
                  <GalleryImage key={photo.id} photoId={photo.id} size="display" alt={caption} style={StyleSheet.absoluteFill} />
                  <Pressable
                    onPress={() => setIndex(index - 1)}
                    disabled={index === 0}
                    accessibilityRole="button"
                    accessibilityLabel={t('m.gallery.previous')}
                    aria-disabled={index === 0}
                    style={[styles.pager, styles.pagerLeft, index === 0 && styles.hidden]}>
                    <Ionicons name="chevron-back" size={px(22)} color={colors.onPrimary} />
                  </Pressable>
                  <Pressable
                    onPress={() => setIndex(index + 1)}
                    disabled={index >= data.photos.length - 1}
                    accessibilityRole="button"
                    accessibilityLabel={t('m.gallery.next')}
                    aria-disabled={index >= data.photos.length - 1}
                    style={[styles.pager, styles.pagerRight, index >= data.photos.length - 1 && styles.hidden]}>
                    <Ionicons name="chevron-forward" size={px(22)} color={colors.onPrimary} />
                  </Pressable>
                </View>
                <View style={styles.captions}>
                  {caption ? (
                    <Label size={15} weight={700} color={colors.onPrimary}>
                      {caption}
                    </Label>
                  ) : null}
                  <Label size={13} color={identityColors.captionGrey}>
                    {t('m.gallery.photoCredit', { date: formatDate(data.albumDate, language), publisher: data.publisher })}
                  </Label>
                  {photo.blurred ? (
                    <Label size={13} color={identityColors.captionGrey}>
                      {t('m.gallery.blurred')}
                    </Label>
                  ) : null}
                </View>
              </ScrollView>

              <SafeAreaView edges={['bottom']} style={styles.footer}>
                <View style={styles.buttons}>
                  <Pressable onPress={share} accessibilityRole="button" style={({ pressed }) => [styles.darkButton, styles.share, pressed && styles.pressed]}>
                    <Label size={18} weight={700} color={colors.onPrimary}>
                      {t('m.common.share')}
                    </Label>
                  </Pressable>
                  <Pressable onPress={() => setRemoving(true)} accessibilityRole="button" style={({ pressed }) => [styles.darkButton, styles.remove, pressed && styles.pressed]}>
                    <Label size={18} weight={700} color={colors.onPrimary}>
                      {t('m.gallery.removeTitle')}
                    </Label>
                  </Pressable>
                </View>
                <Label size={13} color={identityColors.captionGrey} align="center">
                  {t('m.gallery.removeAsk')}
                </Label>
              </SafeAreaView>
              <RemovalSheet key={photo.id} photoId={photo.id} visible={removing} onClose={() => setRemoving(false)} />
            </>
          );
        }}
      </QueryView>
    </View>
  );
}

const REASONS: Reason[] = ['appears_in_photo', 'safety', 'inaccurate', 'other'];

/** The removal request as a white sheet over the photo: a reason, an optional note, then a receipt. */
function RemovalSheet({ photoId, visible, onClose }: { photoId: string; visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [reason, setReason] = useState<Reason>('appears_in_photo');
  const [note, setNote] = useState('');
  const [receipt, setReceipt] = useState<RemovalReceipt | null>(null);
  const send = useApiAction(async () => {
    setReceipt(await api().requestPhotoRemoval(photoId, { reason, note: note.trim() }));
  });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={styles.flex} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('m.common.close')} />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <View style={styles.sheetHead}>
            <Label size={22} weight={700} header>
              {t('m.gallery.removeTitle')}
            </Label>
            <HeaderTile icon="close" label={t('m.common.close')} onPress={onClose} />
          </View>
          <Label size={13} color={colors.textMuted}>
            {t('m.gallery.removeHint')}
          </Label>
          {receipt ? (
            <Notice tone="success">{t('m.gallery.receipt', { ref: receipt.requestRef, due: formatDateTime(receipt.dueAt, language) })}</Notice>
          ) : (
            <>
              <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.gallery.removeTitle')}>
                {REASONS.map((key) => (
                  <Pressable
                    key={key}
                    onPress={() => setReason(key)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: reason === key }}
                    aria-checked={reason === key}
                    style={[styles.chip, reason === key && styles.chipOn]}>
                    <Label size={15} weight={600} color={reason === key ? colors.onPrimary : identityColors.black}>
                      {t(`m.gallery.reason_${key}`)}
                    </Label>
                  </Pressable>
                ))}
              </View>
              <TextField label={t('m.gallery.note')} optional value={note} onChangeText={setNote} multiline maxLength={500} />
              {send.error ? <Notice tone="error">{errorMessage(t, send.error)}</Notice> : null}
              <Pressable
                onPress={() => void send.run()}
                disabled={send.busy}
                accessibilityRole="button"
                style={({ pressed }) => [styles.sendButton, (send.busy || pressed) && styles.pressed]}>
                <Label size={18} weight={700} color={colors.onPrimary}>
                  {send.busy ? t('m.common.sending') : t('m.gallery.sendRequest')}
                </Label>
              </Pressable>
            </>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: identityColors.camera },
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 30, paddingTop: 20, paddingBottom: 18 },
  titles: { flex: 1 },
  darkTile: { width: 41, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: identityColors.cameraTile },
  darkTileSpace: { width: 41 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingBottom: 16 },
  frame: { width: '100%', maxHeight: 520, alignSelf: 'center', backgroundColor: identityColors.cameraTile },
  pager: { position: 'absolute', top: '50%', marginTop: -22, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(21, 14, 16, 0.55)' },
  pagerLeft: { left: 10 },
  pagerRight: { right: 10 },
  hidden: { opacity: 0 },
  captions: { paddingHorizontal: 30, paddingTop: 22, gap: 8 },
  footer: { paddingHorizontal: 30, paddingBottom: 16, gap: 14 },
  buttons: { flexDirection: 'row', gap: 22 },
  darkButton: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: identityColors.cameraTile },
  share: { flex: 158 },
  remove: { flex: 200 },
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 30, paddingTop: 24, paddingBottom: 20, gap: 16 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 8 },
  chip: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14.5, borderWidth: 1, borderColor: identityColors.chipEdge, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  sendButton: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
});
