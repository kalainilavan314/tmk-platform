import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@my-people/design-tokens/mobile';
import {
  AppText,
  Button,
  Notice,
  fontFamilyFor,
  readOfflineCard,
  type OfflineCardPreview,
  useLanguage,
  useSession,
  figmaStyles,
  px,
} from '@my-people/mobile-ui';

import { ZigzagEdge } from '@/components/ZigzagEdge';
import { OfflineCard } from '@/features/membership/OfflineCard';
import { chooseLanguage, type AppLanguage } from '@/lib/i18n';

type IconName = ComponentProps<typeof Ionicons>['name'];

const LANGUAGES: { key: AppLanguage; label: string }[] = [
  { key: 'en', label: 'English' },
  { key: 'ta', label: 'தமிழ்' },
];

/** The three promises under the tagline, each on its own coloured tile (Figma A01). */
const FEATURES: { key: 'featureVerified' | 'featureEvents' | 'featureHelp'; icon: IconName; tile: string; ink: string }[] = [
  { key: 'featureVerified', icon: 'shield-checkmark-outline', tile: '#FDECEC', ink: colors.primary },
  { key: 'featureEvents', icon: 'calendar-outline', tile: '#FFECB0', ink: '#7A5200' },
  { key: 'featureHelp', icon: 'hand-left-outline', tile: '#EFF6E4', ink: '#3C6E1F' },
];

/**
 * A01, as the owner's Figma design draws it (5 December 2026): the red top with the language switch,
 * the TMK emblem and names, the gold zig-zag edge; then the tagline, three promises and the two
 * buttons. Sizes, weights and colours are Figma's; "My People" is TMK.
 */
/**
 * Figma draws A01 for a tall phone (440 × 956); laid out in full it needs about 960 Figma points with
 * the status bar. On a phone shorter than that (iPhone SE, 16:9 and many 18.5:9 Androids) the emblem
 * and the space around it shrink instead of the text, so the screen still fits without scrolling and
 * every line stays readable.
 */
const FULL_LAYOUT_HEIGHT = 960;

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Android draws edge to edge, so its window height includes the navigation bar: leave it out.
  // FULL_LAYOUT_HEIGHT already counts a status bar.
  const guessShort = window.width < 600 && window.height - insets.bottom < px(FULL_LAYOUT_HEIGHT);
  // A large font size set on the phone makes the text taller than any guess, so the screen also
  // checks itself: if the full layout does not fit, it switches to the short one (never back, so it
  // cannot flicker between the two).
  const [overflowed, setOverflowed] = useState(false);
  const short = guessShort || overflowed;
  const sizes = useRef({ view: 0, content: 0 });
  const checkFit = () => {
    const { view, content } = sizes.current;
    if (!short && view > 0 && content > view + 1) setOverflowed(true);
  };
  const language = useLanguage();
  const { state, retry } = useSession();
  const [offlineCard, setOfflineCard] = useState<OfflineCardPreview | null>(null);
  useEffect(() => {
    if (state.status !== 'unreachable') return;
    let active = true;
    void readOfflineCard().then((saved) => { if (active) setOfflineCard(saved); });
    return () => { active = false; };
  }, [state.status]);
  const notConfigured = state.status === 'not_configured';
  const font = (weight: 400 | 500 | 700 | 800, lang: string = language) => ({ fontFamily: fontFamilyFor(lang, weight) });

  return (
    <View style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        bounces={false}
        onLayout={(event) => {
          sizes.current.view = event.nativeEvent.layout.height;
          checkFit();
        }}
        onContentSizeChange={(_, height) => {
          sizes.current.content = height;
          checkFit();
        }}>
        <View style={styles.red}>
          <SafeAreaView edges={['top']}>
            <View style={styles.switchRow}>
              <View style={styles.switchTrack} accessibilityRole="radiogroup" accessibilityLabel={t('m.welcome.chooseLanguage')}>
                {LANGUAGES.map((option) => {
                  const active = option.key === language;
                  return (
                    <Pressable
                      key={option.key}
                      onPress={() => void chooseLanguage(option.key)}
                      accessibilityRole="radio"
                      aria-checked={active}
                      hitSlop={6}
                      style={[styles.switchOption, active && styles.switchActive]}>
                      <Text style={[active ? styles.switchActiveText : styles.switchText, font(700, option.key)]}>{option.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View style={[styles.brand, short && styles.brandShort]}>
              <View style={[styles.emblem, short && styles.emblemShort]} accessible={false}>
                <View style={[styles.emblemDisc, short && styles.emblemDiscShort]} />
                <Image source={require('../../assets/brand/logo.png')} style={[styles.emblemImage, short && styles.emblemShort]} resizeMode="contain" accessible={false} />
              </View>
              <Text style={[styles.name, language === 'ta' && styles.nameTamil, font(800)]} accessibilityRole="header">
                {t('m.welcome.title')}
              </Text>
              <Text style={[styles.nameOther, font(500, language === 'ta' ? 'en' : 'ta')]}>{t('m.welcome.titleOther')}</Text>
            </View>
          </SafeAreaView>
        </View>
        <ZigzagEdge />

        <View style={[styles.body, short && styles.bodyShort]}>
          <Text style={[styles.tagline, font(700)]}>{`${t('m.welcome.taglineOne')}\n${t('m.welcome.taglineTwo')}`}</Text>
          <Text style={[styles.intro, font(500)]}>{t('m.welcome.intro')}</Text>

          <View style={styles.features}>
            {FEATURES.map((feature) => (
              <View key={feature.key} style={styles.feature}>
                <View style={[styles.featureTile, { backgroundColor: feature.tile }]} accessible={false}>
                  <Ionicons name={feature.icon} size={px(24)} color={feature.ink} />
                </View>
                <Text style={[styles.featureLabel, font(700)]}>{t(`m.welcome.${feature.key}`)}</Text>
              </View>
            ))}
          </View>

          {state.status === 'signed_out' && state.expired ? <Notice tone="warning">{t('m.welcome.expired')}</Notice> : null}
          {notConfigured ? <Notice tone="error">{t('m.welcome.notConfigured')}</Notice> : null}
          {state.status === 'unreachable' ? (
            <View style={styles.gap}>
              <Notice tone="error">{t('m.welcome.unreachable')}</Notice>
              {offlineCard ? <OfflineCard preview={offlineCard} /> : null}
              <Button label={t('m.common.retry')} variant="secondary" icon="refresh" onPress={retry} />
            </View>
          ) : null}

          <SafeAreaView edges={['bottom']} style={[styles.actions, short && styles.actionsShort]}>
            <Pressable
              onPress={() => router.push('/register')}
              disabled={notConfigured}
              accessibilityRole="button"
              style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed, notConfigured && styles.disabled]}>
              <Text style={[styles.primaryText, font(700)]}>{t('m.welcome.joinTmk')}</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/sign-in')}
              disabled={notConfigured}
              accessibilityRole="button"
              style={({ pressed }) => [styles.secondary, pressed && styles.secondaryPressed, notConfigured && styles.disabled]}>
              <Text style={[styles.secondaryText, font(700)]}>{t('m.welcome.signInLink')}</Text>
            </Pressable>
            {/* S11: Community Support needs no account; kept as a quiet link under the Figma buttons. */}
            <Pressable onPress={() => router.push('/help/support')} disabled={notConfigured} accessibilityRole="link" hitSlop={12} style={styles.helpLink}>
              <AppText step="secondary" tone="primary" style={styles.centred}>
                {t('m.support.welcomeLink')}
              </AppText>
            </Pressable>
          </SafeAreaView>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  scroll: { flexGrow: 1 },
  // The red top: Figma's 440 × 497 frame, its content laid out in flow so it fits every phone.
  red: { backgroundColor: colors.primary, paddingBottom: 34 },
  switchRow: { alignItems: 'flex-end', paddingHorizontal: 30, paddingTop: 20 },
  switchTrack: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.track, borderRadius: 10, padding: 4, height: 44, gap: 4 },
  switchOption: { height: 36, minWidth: 74, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  switchActive: { backgroundColor: colors.card, minWidth: 112 },
  switchActiveText: { color: colors.primary, fontSize: 13 },
  switchText: { color: colors.textSecondary, fontSize: 11 },
  brand: { alignItems: 'center', gap: 15, marginTop: 43 },
  emblem: { width: 204, height: 204, alignItems: 'center', justifyContent: 'center' },
  emblemDisc: { position: 'absolute', width: 198, height: 198, borderRadius: 99, backgroundColor: colors.card },
  emblemImage: { width: 204, height: 204 },
  brandShort: { marginTop: 20 },
  emblemShort: { width: 140, height: 140 },
  emblemDiscShort: { width: 136, height: 136, borderRadius: 68 },
  name: { color: colors.onPhoto, fontSize: 38, lineHeight: 46, textAlign: 'center' },
  // The Tamil name is long; one size down keeps it on one line on a 360 px phone.
  nameTamil: { fontSize: 28, lineHeight: 40 },
  nameOther: { color: colors.onPhoto, fontSize: 20, lineHeight: 30, textAlign: 'center', marginTop: -6 },
  body: { flex: 1, paddingHorizontal: 27, paddingTop: 42, gap: 20 },
  bodyShort: { paddingTop: 24, gap: 14 },
  tagline: { color: '#000000', fontSize: 20, lineHeight: 26, textAlign: 'center' },
  intro: { color: '#6B5D60', fontSize: 16, lineHeight: 22, textAlign: 'center', marginTop: -6, paddingHorizontal: 8 },
  features: { flexDirection: 'row', justifyContent: 'center', gap: 28, marginTop: 14 },
  feature: { width: 94, alignItems: 'center', gap: 10 },
  featureTile: { width: 70, height: 65, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  // Figma's labels run a little past their 94 px column ("Verified Members" is one line), so the
  // label may use the gap beside it instead of wrapping on narrow phones.
  featureLabel: { color: '#000000', fontSize: 12, lineHeight: 16, textAlign: 'center', marginHorizontal: -12 },
  gap: { gap: spacing[3] },
  actions: { marginTop: 'auto', paddingTop: 28, paddingBottom: 12, gap: 14 },
  actionsShort: { paddingTop: 16 },
  primary: { height: 50, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  primaryPressed: { backgroundColor: colors.primaryDark },
  primaryText: { color: colors.onPrimary, fontSize: 16 },
  secondary: { height: 50, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  secondaryPressed: { backgroundColor: colors.surfaceVariant },
  secondaryText: { color: colors.text, fontSize: 16 },
  disabled: { opacity: 0.45 },
  // Not in the Figma frame, so it takes only its line of text; hitSlop keeps the tap area 44 pt tall.
  helpLink: { alignItems: 'center', justifyContent: 'center', marginTop: -4 },
  centred: { textAlign: 'center' },
});
