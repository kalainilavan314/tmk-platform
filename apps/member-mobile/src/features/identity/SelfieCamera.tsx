import Ionicons from '@expo/vector-icons/Ionicons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { colors, identityColors } from '@my-people/design-tokens/mobile';

import { errorMessage } from '@/lib/errors';

import { Label } from './parts';
import { discardFile, prepareImage } from './pickImage';
import { useDocumentUpload } from './useDocumentUpload';
import { figmaStyles, px } from '@my-people/mobile-ui';

const FRAME_WIDTH = 300;
const FRAME_HEIGHT = 380;
// Figma's oval guide: 261 × 343 inside the dark page.
const OVAL_RX = 130.5;
const OVAL_RY = 171.5;

type Props = {
  onClose: () => void;
  /** The bulb: back to A07's tips. */
  onTips: () => void;
  /** The server acknowledged the selfie. */
  onDone: () => void;
  onFlagged?: () => void;
  onCameraDenied?: () => void;
};

/** The dark cover with an oval hole, so the camera shows only inside the guide. */
function OvalMask() {
  const cx = FRAME_WIDTH / 2;
  const cy = FRAME_HEIGHT / 2;
  const hole = `M${cx - OVAL_RX},${cy} a${OVAL_RX},${OVAL_RY} 0 1,0 ${OVAL_RX * 2},0 a${OVAL_RX},${OVAL_RY} 0 1,0 ${-OVAL_RX * 2},0 Z`;
  return (
    <Svg width={px(FRAME_WIDTH)} height={px(FRAME_HEIGHT)} viewBox={`0 0 ${FRAME_WIDTH} ${FRAME_HEIGHT}`} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path d={`M0,0 H${FRAME_WIDTH} V${FRAME_HEIGHT} H0 Z ${hole}`} fill={identityColors.camera} fillRule="evenodd" />
      <Ellipse cx={cx} cy={cy} rx={OVAL_RX} ry={OVAL_RY} stroke={identityColors.cameraGuide} strokeWidth={3} fill="none" />
    </Svg>
  );
}

/**
 * A08 "Take selfie": the front camera live inside Figma's gold oval, on the dark page. The member
 * presses the round button to take the picture (nothing is captured on its own), checks it, then
 * chooses "Use this photo" to send it or "Retake". A selfie is camera-only (FR-REG-014); the shot
 * stays in the app's private cache until the server has it, then it is deleted (FR-REG-035).
 * No face detection runs on the phone: the reviewer compares the selfie with the ID.
 */
export function SelfieCamera({ onClose, onTips, onDone, onFlagged, onCameraDenied }: Props) {
  const { t } = useTranslation();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<ComponentRef<typeof CameraView>>(null);
  const [ready, setReady] = useState(false);
  const [shot, setShot] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  const upload = useDocumentUpload('selfie', { onUploaded: onDone, onFlagged, onCameraDenied });
  const sending = preparing || upload.percent !== null;

  const blocked = permission !== null && !permission.granted && !permission.canAskAgain;
  useEffect(() => {
    if (blocked) onCameraDenied?.();
  }, [blocked, onCameraDenied]);

  const capture = async () => {
    if (!camera.current || capturing) return;
    setCapturing(true);
    setFailure(null);
    try {
      const picture = await camera.current.takePictureAsync({ quality: 0.8, exif: false, shutterSound: false });
      setShot(picture.uri);
    } catch (error) {
      setFailure(error);
    } finally {
      setCapturing(false);
    }
  };

  const retake = () => {
    if (shot) discardFile(shot);
    setShot(null);
    setFailure(null);
  };

  const use = async () => {
    if (!shot) return;
    setPreparing(true);
    setFailure(null);
    try {
      upload.send(await prepareImage(shot));
    } catch (error) {
      setFailure(error);
    } finally {
      setPreparing(false);
    }
  };

  const problem = failure ?? upload.error;

  let frame;
  if (!permission) {
    frame = <View style={styles.frame} />;
  } else if (!permission.granted) {
    frame = (
      <View style={[styles.frame, styles.askBox]}>
        <Ionicons name="camera-outline" size={px(36)} color={identityColors.cameraMuted} accessible={false} />
        <Label size={15} color={identityColors.cameraMuted} align="center">
          {blocked ? t('m.verify.selfieDenied') : t('m.verify.cameraAsk')}
        </Label>
        {permission.canAskAgain ? (
          <Pressable onPress={() => void requestPermission()} accessibilityRole="button" style={({ pressed }) => [styles.dark, styles.askButton, pressed && styles.pressed]}>
            <Label size={15} weight={700} color={colors.onPrimary}>
              {t('m.verify.allowCamera')}
            </Label>
          </Pressable>
        ) : null}
      </View>
    );
  } else {
    frame = (
      <View style={styles.frame} accessible accessibilityRole="image" accessibilityLabel={t('m.verify.cameraPreview')}>
        {shot ? (
          <Image source={{ uri: shot }} style={[StyleSheet.absoluteFill, styles.mirrored]} resizeMode="cover" accessible={false} />
        ) : (
          <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="front" onCameraReady={() => setReady(true)} />
        )}
        <OvalMask />
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.page}>
      <View style={styles.header}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('m.common.close')} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
          <Ionicons name="close" size={px(24)} color={colors.onPrimary} />
        </Pressable>
        <View style={styles.titles}>
          <Label size={22} weight={700} color={colors.onPrimary} header>
            {t('m.verify.takeSelfie')}
          </Label>
          <Label size={13} color={identityColors.cameraMuted}>
            {t('m.verify.liveOnly')}
          </Label>
        </View>
        <Pressable onPress={onTips} accessibilityRole="button" accessibilityLabel={t('m.verify.selfieTips')} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
          <Ionicons name="bulb-outline" size={px(22)} color={colors.onPrimary} />
        </Pressable>
      </View>

      <View style={styles.body}>
        {shot ? (
          <View style={styles.badge}>
            <Ionicons name="checkmark" size={px(12)} color={colors.successText} accessible={false} />
            <Label size={13} weight={700} color={colors.successText}>
              {t('m.verify.photoTaken')}
            </Label>
          </View>
        ) : (
          <View style={[styles.badge, styles.badgeDark]}>
            <Label size={13} weight={700} color={identityColors.cameraMuted}>
              {t('m.verify.keepInOval')}
            </Label>
          </View>
        )}
        {frame}
        <View style={styles.words}>
          <Label size={22} weight={700} color={colors.onPrimary} align="center">
            {shot ? t('m.verify.checkPhoto') : t('m.verify.lookStraight')}
          </Label>
          <Label size={15} color={identityColors.cameraMuted} align="center">
            {upload.interrupted
              ? t('m.verify.pausedAt', { percent: upload.pausedAt })
              : upload.percent !== null
                ? t('m.verify.uploadProgress', { percent: upload.percent })
                : shot
                  ? t('m.verify.checkPhotoHint')
                  : t('m.verify.pressToCapture')}
          </Label>
          {problem ? (
            <Label size={13} weight={600} color={colors.primaryLight} align="center">
              {errorMessage(t, problem)}
            </Label>
          ) : null}
        </View>
        <Pressable
          onPress={() => void capture()}
          disabled={!ready || shot !== null || capturing}
          accessibilityRole="button"
          accessibilityLabel={t('m.verify.capture')}
          accessibilityState={{ disabled: !ready || shot !== null, busy: capturing }}
          style={[styles.shutter, (!ready || shot !== null) && styles.shutterOff]}>
          <View style={styles.shutterInner}>{capturing ? <ActivityIndicator color={colors.primary} /> : null}</View>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Pressable
          onPress={retake}
          disabled={!shot || sending}
          accessibilityRole="button"
          accessibilityState={{ disabled: !shot || sending }}
          style={({ pressed }) => [styles.half, styles.dark, (!shot || sending) && styles.off, pressed && styles.pressed]}>
          <Label size={18} weight={700} color={colors.onPrimary}>
            {t('m.verify.retake')}
          </Label>
        </Pressable>
        <Pressable
          onPress={upload.interrupted ? upload.retry : () => void use()}
          disabled={!shot || sending}
          accessibilityRole="button"
          accessibilityState={{ disabled: !shot || sending, busy: sending }}
          style={({ pressed }) => [styles.half, styles.gold, (!shot || sending) && styles.off, pressed && styles.pressed]}>
          {sending ? <ActivityIndicator color={colors.text} /> : null}
          <Label size={18} weight={700}>
            {upload.interrupted ? t('m.verify.retry') : t('m.verify.usePhoto')}
          </Label>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: identityColors.camera },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 13, paddingHorizontal: 30, paddingTop: 22 },
  titles: { flex: 1 },
  tile: { width: 41, height: 40, borderRadius: 10, backgroundColor: identityColors.cameraTile, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22, paddingHorizontal: 30 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 24,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.successBackground,
  },
  badgeDark: { backgroundColor: identityColors.cameraTile },
  frame: { width: FRAME_WIDTH, height: FRAME_HEIGHT, overflow: 'hidden', backgroundColor: identityColors.camera },
  askBox: { alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 30 },
  askButton: { height: 44, paddingHorizontal: 20, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  // The front camera's preview is mirrored; the taken photo is shown the same way so it matches.
  mirrored: { transform: [{ scaleX: -1 }] },
  words: { width: 292, gap: 17 },
  shutter: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOff: { opacity: 0.4 },
  shutterInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { flexDirection: 'row', gap: 24, paddingHorizontal: 30, paddingTop: 16, paddingBottom: 18, maxWidth: 440, width: '100%', alignSelf: 'center' },
  half: { flex: 1, height: 50, borderRadius: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  dark: { backgroundColor: identityColors.cameraTile },
  gold: { backgroundColor: identityColors.cameraGuide },
  off: { opacity: 0.45 },
  pressed: { opacity: 0.8 },
});
