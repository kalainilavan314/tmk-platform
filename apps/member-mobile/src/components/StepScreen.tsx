import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@my-people/design-tokens/mobile';
import { fontFamilyFor, useLanguage, figmaStyles, px } from '@my-people/mobile-ui';

type Props = {
  title: string;
  /** "Step 1 of 4 · Account", "Profile 1 of 2": the grey line under the title; H03 has none. */
  subtitle?: string;
  /** How many segments the progress bar has, and how many of them are red; 0 hides the bar (A11). */
  steps: number;
  current: number;
  /** Space above the panel's first block; 50 px under a progress bar, 23 px without one (A11). */
  panelTop?: number;
  onBack: () => void;
  /** The buttons in the white strip under the cream panel; none on A16, whose buttons sit in the panel. */
  footer?: ReactNode;
  /** The filled segments' colour: red for sign-up and identity, gold for the optional questions (A15). */
  progressColor?: string;
  /** Space between the form's blocks; Figma uses 23 to 37 px depending on the screen. */
  gap?: number;
  /** A 45 × 41 tile on the right of the header, such as H06's share button. */
  action?: ReactNode;
  children: ReactNode;
};

/**
 * The frame of the Figma sign-up and identity screens (A03 to A09, A11, A13, A14): a white header with the 45 × 41 back tile,
 * the 22 px title and its step line; a cream panel between two fine lines holding the progress bar
 * and the form in a 382 px column; the buttons fixed in a white strip at the bottom (A15, A16 too).
 */
export function StepScreen({ title, subtitle, steps, current, onBack, footer, progressColor = colors.primary, gap = 28, panelTop = 50, action, children }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const font = (weight: 400 | 700) => ({ fontFamily: fontFamilyFor(language, weight) });

  return (
    <View style={styles.page}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t('m.common.back')}
          hitSlop={4}
          style={({ pressed }) => [styles.back, pressed && styles.backPressed]}>
          <Ionicons name="chevron-back" size={px(22)} color={colors.text} />
        </Pressable>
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

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.select({ ios: 'padding', android: undefined })}>
        <ScrollView style={styles.panel} contentContainerStyle={[styles.panelContent, { paddingTop: panelTop }]} keyboardShouldPersistTaps="handled">
          <View style={[styles.column, { gap }]}>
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
