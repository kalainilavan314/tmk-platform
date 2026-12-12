import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, homeColors } from '@my-people/design-tokens/mobile';
import { fontFamilyFor, useLanguage, figmaStyles, px } from '@my-people/mobile-ui';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  title: string;
  /** "Step 1 of 4 · Account", "Profile 1 of 2": the grey line under the title; H03 has none. */
  subtitle?: string;
  /** How many segments the progress bar has, and how many of them are red; 0 hides the bar (A11). */
  steps: number;
  current: number;
  /** Space above the panel's first block; 50 px under a progress bar, 23 px without one (A11). */
  panelTop?: number;
  /** The back tile; a tab's own screen (E01, G01, P01) has none and its title starts at the edge. */
  onBack?: () => void;
  /** The back tile's icon: a chevron, or M36's cross. */
  backIcon?: IconName;
  /** The buttons in the white strip under the cream panel; none on A16, whose buttons sit in the panel. */
  footer?: ReactNode;
  /** The filled segments' colour: red for sign-up and identity, gold for the optional questions (A15). */
  progressColor?: string;
  /** Space between the form's blocks; Figma uses 23 to 37 px depending on the screen. */
  gap?: number;
  /** A 45 × 41 tile on the right of the header, such as H06's share button. */
  action?: ReactNode;
  /** Pull to refresh on the panel. */
  onRefresh?: () => void;
  refreshing?: boolean;
  children: ReactNode;
};

/** Figma's 45 × 41 header tile (Frame 39, 58): back, share, map and filter buttons, with an optional gold dot. */
export function HeaderTile({ icon, label, onPress, dot = false }: { icon: IconName; label: string; onPress: () => void; dot?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} style={({ pressed }) => [styles.back, pressed && styles.backPressed]}>
      <Ionicons name={icon} size={px(22)} color={colors.text} />
      {dot ? <View style={styles.dot} accessible={false} /> : null}
    </Pressable>
  );
}

/**
 * The frame of the Figma sign-up and identity screens (A03 to A09, A11, A13, A14): a white header with the 45 × 41 back tile,
 * the 22 px title and its step line; a cream panel between two fine lines holding the progress bar
 * and the form in a 382 px column; the buttons fixed in a white strip at the bottom (A15, A16 too).
 */
export function StepScreen({ title, subtitle, steps, current, onBack, backIcon = 'chevron-back', footer, progressColor = colors.primary, gap = 28, panelTop = 50, action, onRefresh, refreshing = false, children }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const font = (weight: 400 | 700) => ({ fontFamily: fontFamilyFor(language, weight) });
  // On a short phone a form that does not fit tightens the space above it and between its blocks,
  // so it fits on one screen where it can (A03 has a NIC field Figma does not draw). Checked only
  // with the keyboard closed, and never undone, so the form does not move while someone types.
  const [compact, setCompact] = useState(false);
  const sizes = useRef({ view: 0, content: 0 });
  const checkFit = () => {
    const { view, content } = sizes.current;
    if (!compact && view > 0 && content > view + 1 && !Keyboard.isVisible()) setCompact(true);
  };

  return (
    <View style={styles.page}>
      <SafeAreaView edges={['top']} style={styles.header}>
        {onBack ? <HeaderTile icon={backIcon} label={backIcon === 'close' ? t('m.common.close') : t('m.common.back')} onPress={onBack} /> : null}
        <View style={[styles.titles, !subtitle && styles.titleOnly]}>
          <Text style={[styles.title, font(700)]} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, font(400)]} accessibilityLiveRegion="polite">
              {subtitle}
            </Text>
          ) : null}
        </View>
        {action}
      </SafeAreaView>

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          style={styles.panel}
          contentContainerStyle={[styles.panelContent, { paddingTop: px(compact ? panelTop / 2 : panelTop) }]}
          keyboardShouldPersistTaps="handled"
          onLayout={(event) => {
            sizes.current.view = event.nativeEvent.layout.height;
            checkFit();
          }}
          onContentSizeChange={(_, height) => {
            sizes.current.content = height;
            checkFit();
          }}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}>
          <View style={[styles.column, { gap: px(compact ? gap / 2 : gap) }]}>
            {steps > 0 ? (
              <View style={styles.progress} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {Array.from({ length: steps }, (_, index) => (
                  <View key={index} style={[styles.segment, index < current && { backgroundColor: progressColor }]} />
                ))}
              </View>
            ) : null}
            {children}
          </View>
        </ScrollView>

        {footer ? (
          <SafeAreaView edges={['bottom']} style={styles.footer}>
            <View style={styles.footerColumn}>{footer}</View>
          </SafeAreaView>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.card },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
    paddingHorizontal: 30,
    paddingTop: 22,
    paddingBottom: 18,
    backgroundColor: colors.card,
  },
  // Figma's Frame 39: a 45 × 41 tile, radius 15, in the page colour.
  back: {
    width: 45,
    height: 41,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.page,
  },
  backPressed: { backgroundColor: colors.track },
  // The filter tile's 8 px gold dot while filters are on (E01).
  dot: { position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: homeColors.unreadDot },
  titles: { flex: 1 },
  // A title alone sits centred on the 41 px back tile (H03).
  titleOnly: { minHeight: 41, justifyContent: 'center' },
  title: { color: colors.text, fontSize: 22, lineHeight: 28 },
  subtitle: { color: colors.textMuted, fontSize: 13, lineHeight: 17 },
  panel: {
    flex: 1,
    backgroundColor: colors.page,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  panelContent: { flexGrow: 1, paddingBottom: 32, paddingHorizontal: 29 },
  column: { width: '100%', maxWidth: 382, alignSelf: 'center' },
  progress: { flexDirection: 'row', gap: 9 },
  segment: { flex: 1, height: 6, borderRadius: 20, backgroundColor: colors.border },
  footer: { backgroundColor: colors.card, paddingHorizontal: 29, paddingTop: 22, paddingBottom: 18 },
  footerColumn: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 14 },
});
