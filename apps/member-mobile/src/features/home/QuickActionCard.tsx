import Ionicons from '@expo/vector-icons/Ionicons';
import type { HomeView } from '@my-people/api-client';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, photoCaption, spacing } from '@my-people/design-tokens/mobile';
import { AppText } from '@my-people/mobile-ui';

import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';

import { FEATURE_ICONS, FEATURE_PHOTOS, FEATURE_ROUTES } from './features';

type Feature = HomeView['quickActions'][number];

/** The three shapes of the owner's Home layout. */
export type QuickActionShape = 'hero' | 'half' | 'row';

const RADIUS = 20;

/**
 * A Home quick action in the dark glass theme (owner's brief, 29 November 2026). "hero": the full
 * photo with a dark fade along its lower edge and a frosted charcoal caption (white icon and name,
 * cyan arrow); "half": an equal photo tile over a solid charcoal footer; "row": a quiet raised
 * surface with a thumbnail, the name and one arrow. Photos keep their natural colour. A locked
 * action dims its photo and shows a lock and the reason instead of the arrow.
 */
export function QuickActionCard({ feature, shape }: { feature: Feature; shape: QuickActionShape }) {
  const { t } = useTranslation();
  const { largeText } = useResponsiveLayout();
  // Two half tiles need 2 × 150 px plus the gap inside the page's 16 px margins; on narrower
  // phones they stack, and then take the wide photo shape instead of a tall one.
  const stacked = useWindowDimensions().width < 344;
  const route = FEATURE_ROUTES[feature.key];
  const photo = FEATURE_PHOTOS[feature.key];
  const label = t(`m.home.feature_${feature.key}`, { defaultValue: feature.key });
  const reason = !feature.available
    ? t(`m.home.reason_${feature.reason}`, { defaultValue: t('m.home.locked') })
    : route
      ? null
      : t('m.common.notBuilt');
  const opens = feature.available && route !== undefined;
  const icon = opens ? (FEATURE_ICONS[feature.key] ?? 'ellipse-outline') : 'lock-closed-outline';

  const name = (
    <View style={styles.copy}>
      <AppText
        step="section"
        style={[styles.label, shape === 'hero' && styles.heroLabel, shape === 'half' && styles.halfLabel, largeText && styles.largeTextLabel]}
        numberOfLines={2}>
        {label}
      </AppText>
      {reason ? (
        <AppText step="caption" tone="secondary" numberOfLines={2}>
          {reason}
        </AppText>
      ) : null}
    </View>
  );
  const arrow = opens ? (
    <Ionicons
      name="chevron-forward"
      size={shape === 'half' ? 18 : 22}
      color={shape === 'hero' ? colors.primary : colors.textSecondary}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  ) : null;
  const leadingIcon = (
    <Ionicons name={icon} size={shape === 'hero' ? 26 : 20} color={colors.onPhoto} accessibilityElementsHidden importantForAccessibility="no" />
  );
  const picture = photo ? (
    <Image source={photo} style={[styles.photo, !opens && styles.locked]} resizeMode="cover" accessible={false} />
  ) : (
    <View style={[styles.photo, styles.noPhoto]} />
  );

  return (
    <Pressable
      onPress={() => route && router.push(route)}
      disabled={!opens}
      accessibilityRole={opens ? 'link' : 'text'}
      accessibilityLabel={[label, reason].filter(Boolean).join('. ')}
      aria-disabled={!opens}
      style={({ pressed }) => [styles.card, styles[shape], shape === 'half' && stacked && styles.stackedHalf, pressed && styles.pressed]}>
      {shape === 'hero' ? (
        <View style={styles.heroPhoto}>
          {picture}
          <LinearGradient colors={photoCaption.fade} locations={[0.45, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
          <View style={styles.caption}>
            {leadingIcon}
            {name}
            {arrow}
          </View>
        </View>
      ) : shape === 'half' ? (
        <>
          <View style={stacked ? styles.heroPhoto : styles.halfPhoto}>{picture}</View>
          <View style={styles.footer}>
            {leadingIcon}
            {name}
            {arrow}
          </View>
        </>
      ) : (
        <>
          <View style={styles.rowPhoto}>{picture}</View>
          <View style={styles.rowText}>
            {name}
            {arrow}
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS, overflow: 'hidden', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.88 },
  hero: { width: '100%' },
  half: { flexGrow: 1, flexBasis: '46%', minWidth: 150 },
  stackedHalf: { flexBasis: '100%' },
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[3],
    backgroundColor: colors.surfaceVariant,
  },
  heroPhoto: { width: '100%', aspectRatio: 1.75, justifyContent: 'flex-end' },
  halfPhoto: { width: '100%', aspectRatio: 1.35 },
  rowPhoto: { flex: 1, aspectRatio: 1.9, borderRadius: 14, overflow: 'hidden' },
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  noPhoto: { backgroundColor: colors.surfaceVariant },
  locked: { opacity: 0.5 },
  // Frosted charcoal over the photo's faded lower edge; nearly solid where blur is not available.
  caption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    margin: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    minHeight: 60,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: photoCaption.bar,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(12px)' } as object) : null),
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    // Tight enough that a one-word name such as "Volunteer" stays whole in a 158 px tile at 360 px.
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: spacing[3],
    minHeight: 56,
    backgroundColor: colors.card,
  },
  rowText: { flex: 1.15, flexDirection: 'row', alignItems: 'center', gap: spacing[2], paddingRight: spacing[1] },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  label: { fontSize: 17, lineHeight: 23, fontWeight: '700', color: colors.onPhoto },
  heroLabel: { fontSize: 20, lineHeight: 27 },
  halfLabel: { fontSize: 15, lineHeight: 21 },
  largeTextLabel: { fontSize: 17, lineHeight: 24 },
});
