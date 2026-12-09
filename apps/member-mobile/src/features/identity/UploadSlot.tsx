import Ionicons from '@expo/vector-icons/Ionicons';
import type { IdentityDocument, IdentityDocumentKind } from '@my-people/api-client';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Notice, figmaStyles, px } from '@my-people/mobile-ui';

import { errorMessage } from '@/lib/errors';

import { Label, Pill } from './parts';
import { useDocumentUpload } from './useDocumentUpload';

type Props = {
  kind: IdentityDocumentKind;
  /** "Front side", "NIC · back side". */
  title: string;
  /** The image the server holds for this step, or null while one is still needed. */
  received: IdentityDocument | null;
  /** The box's words when empty: "Scan back of NIC", then the smaller lines under it. */
  scanTitle: string;
  scanLines: string[];
  /** A06: "Choose from files" is its own button under the box rather than a line inside it. */
  libraryButton?: boolean;
  /** A11: the reviewer asked for a new photo, so the header says "Replace" instead of a pill. */
  requested?: boolean;
  onUploaded: () => void;
  onFlagged?: () => void;
  onCameraDenied?: () => void;
};

export function megabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * One photo of the identity document as Figma draws it (A05, A06, A11): a header with the side's name
 * and its state, then a 134 px box. Empty, the box is pink with a dashed red edge and opens the camera
 * (the smaller line opens the phone's photos, FR-VOI-007). While sending it shows the share sent; if the
 * connection drops it turns into A17's paused row with Retry, the photo still held on the phone. Once
 * the server acknowledges the photo the box turns green with its size and "Retake photo".
 */
export function UploadSlot({ kind, title, received, scanTitle, scanLines, libraryButton = false, requested = false, onUploaded, onFlagged, onCameraDenied }: Props) {
  const { t } = useTranslation();
  const upload = useDocumentUpload(kind, { onUploaded, onFlagged, onCameraDenied });
  const clear = received?.quality?.checked === true && received.quality.problems.length === 0;

  let box;
  if (upload.percent !== null) {
    box = (
      <View style={[styles.box, styles.sending]}>
        <Label size={15} weight={600} align="center" color={colors.textSecondary}>
          {t('m.verify.uploadProgress', { percent: upload.percent })}
        </Label>
        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityLabel={title}
          accessibilityValue={{ min: 0, max: 100, now: upload.percent }}>
          <View style={[styles.fill, { width: `${upload.percent}%`, backgroundColor: colors.success }]} />
        </View>
      </View>
    );
  } else if (upload.interrupted) {
    box = (
      <View style={[styles.box, styles.paused]}>
        <View style={styles.pausedRow}>
          <View style={styles.pausedTile}>
            <Ionicons name="cloud-offline-outline" size={px(20)} color={identityColors.amberText} accessible={false} />
          </View>
          <View style={styles.flex}>
            <Label size={15} weight={700}>
              {t('m.verify.pausedAt', { percent: upload.pausedAt })}
            </Label>
            <Label size={13} color={colors.textMuted}>
              {t('m.verify.savedOnPhone')}
            </Label>
          </View>
          <Pressable onPress={upload.retry} accessibilityRole="button" style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
            <Label size={13} weight={500}>
              {t('m.verify.retry')}
            </Label>
          </Pressable>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${upload.pausedAt}%`, backgroundColor: colors.zigzagLine }]} />
        </View>
      </View>
    );
  } else if (received) {
    box = (
      <View style={[styles.box, styles.done]}>
        <Ionicons name="checkmark" size={px(30)} color={colors.successText} accessible={false} />
        <Label size={15} weight={600} align="center" color={colors.successText}>
          {t('m.verify.receivedSize', { size: megabytes(received.byteSize) })}
        </Label>
        <Pressable onPress={() => upload.take('camera')} accessibilityRole="button" hitSlop={8}>
          <Label size={13} weight={600} align="center" color={identityColors.dropZoneEdge}>
            {t('m.verify.retakePhoto')}
          </Label>
        </Pressable>
      </View>
    );
  } else {
    box = (
      <View style={[styles.box, styles.empty, requested && styles.emptySoft]}>
        <Pressable
          onPress={() => upload.take('camera')}
          accessibilityRole="button"
          accessibilityLabel={`${scanTitle}. ${scanLines.join(' ')}`}
          style={({ pressed }) => [styles.scan, pressed && styles.pressed]}>
          <Ionicons name="camera-outline" size={px(22)} color={identityColors.dropZoneEdge} accessible={false} />
          <Label size={15} weight={600} align="center" color={identityColors.dropZoneEdge}>
            {scanTitle}
          </Label>
          {(libraryButton ? scanLines : scanLines.slice(0, -1)).map((line) => (
            <Label key={line} size={13} weight={600} align="center" color={identityColors.dropZoneEdge}>
              {line}
            </Label>
          ))}
        </Pressable>
        {!libraryButton && scanLines.length > 0 ? (
          <Pressable onPress={() => upload.take('library')} accessibilityRole="button" hitSlop={8}>
            <Label size={13} weight={600} align="center" color={identityColors.dropZoneEdge}>
              {scanLines[scanLines.length - 1]}
            </Label>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.group}>
      <View style={styles.header}>
        <Label size={15} weight={700} style={styles.flex}>
          {title}
        </Label>
        {requested && !received ? (
          <Label size={13} weight={700} color={identityColors.dropZoneEdge}>
            {t('m.verify.replace')}
          </Label>
        ) : received ? (
          <Pill tone="green" tick label={clear ? t('m.verify.clear') : t('m.verify.received')} />
        ) : (
          <Pill tone="amber" label={t('m.verify.needed')} />
        )}
      </View>
      {box}
      {libraryButton && !received && upload.percent === null && !upload.interrupted ? (
        <Pressable onPress={() => upload.take('library')} accessibilityRole="button" style={({ pressed }) => [styles.files, pressed && styles.pressed]}>
          <Ionicons name="share-outline" size={px(20)} color={colors.text} accessible={false} />
          <Label size={15} weight={600}>
            {t('m.verify.chooseFiles')}
          </Label>
        </Pressable>
      ) : null}
      {upload.denied ? <Notice tone="warning">{t('m.verify.cameraDenied')}</Notice> : null}
      {upload.advice.length > 0 ? (
        <Notice tone="warning" title={t('m.verify.adviceTitle')}>
          {upload.advice.map((problem) => t(`m.verify.advice_${problem}`)).join('\n')}
        </Notice>
      ) : null}
      {upload.error ? <Notice tone="error">{errorMessage(t, upload.error)}</Notice> : null}
    </View>
  );
}

const styles = figmaStyles({
  group: { gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  box: { minHeight: 134, borderRadius: 15, padding: 10, alignItems: 'center', justifyContent: 'center', gap: 7 },
  empty: { backgroundColor: identityColors.dropZone, borderWidth: 1.5, borderStyle: 'dashed', borderColor: identityColors.dropZoneEdge },
  emptySoft: { backgroundColor: colors.card, borderColor: identityColors.dropZoneSoftEdge, minHeight: 140 },
  scan: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 4 },
  done: { backgroundColor: colors.successBackground, borderWidth: 1.5, borderColor: colors.successText },
  sending: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'stretch', paddingHorizontal: 20 },
  paused: { backgroundColor: colors.card, alignItems: 'stretch', justifyContent: 'center', gap: 12 },
  pausedRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  pausedTile: { width: 39, height: 38, borderRadius: 10, backgroundColor: identityColors.amberPanel, alignItems: 'center', justifyContent: 'center' },
  retry: { height: 25, paddingHorizontal: 13, borderRadius: 10, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card, justifyContent: 'center' },
  track: { height: 7, borderRadius: 20, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 7, borderRadius: 20 },
  files: {
    height: 50,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.cardEdgeStrong,
    backgroundColor: colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pressed: { opacity: 0.75 },
});
