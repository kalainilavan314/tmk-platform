import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, type TextSize, useDisplayPreferences } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { Card, Label } from '@/features/identity/parts';
import { SectionTitle, SettingsCard } from '@/features/profile/parts';

const SIZES: readonly TextSize[] = ['standard', 'large', 'larger'];

/**
 * M44 Accessibility and data saver: an in-app text size that works whatever the phone's own setting
 * (FR-VOI-004) and a data saver that loads photos only when tapped (FR-VOI-006). Both apply at once
 * and stay on this phone. Figma's high contrast, reduce motion, read aloud, captions, Wi-Fi-only
 * downloads and saved-content size are not shown: the app has none of them yet.
 */
export default function AccessibilityScreen() {
  const { t } = useTranslation();
  const { textSize, dataSaver, setTextSize, setDataSaver } = useDisplayPreferences();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile/settings'));

  return (
    <StepScreen title={t('m.accessibility.title')} steps={0} current={0} panelTop={45} gap={14} onBack={back}>
      <SectionTitle>{t('m.accessibility.textSize')}</SectionTitle>
      <Card style={styles.sizeCard}>
        <View style={styles.preview}>
          <Label size={20} weight={700}>
            {t('m.accessibility.previewLabel')}
          </Label>
          <Label size={18} color={identityColors.chipEdge} style={styles.flex}>
            {t('m.accessibility.previewSample')}
          </Label>
        </View>
        <SizeSlider value={textSize} onChange={setTextSize} label={t('m.accessibility.textSize')} />
        <View style={styles.ends}>
          <Label size={13} color={colors.textMuted}>
            {t('m.accessibility.small')}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {t('m.accessibility.largest')}
          </Label>
        </View>
      </Card>

      <SectionTitle>{t('m.accessibility.dataSaver')}</SectionTitle>
      <SettingsCard
        rows={[
          {
            title: t('m.accessibility.lessData'),
            detail: t('m.accessibility.lessDataHint'),
            toggle: { value: dataSaver, onChange: setDataSaver },
          },
        ]}
      />
    </StepScreen>
  );
}

/** Figma's text-size track: a grey bar, red up to the chosen size, with a red knob; each stop is a radio. */
function SizeSlider({ value, onChange, label }: { value: TextSize; onChange: (size: TextSize) => void; label: string }) {
  const { t } = useTranslation();
  const index = SIZES.indexOf(value);
  const share = index / (SIZES.length - 1);
  return (
    <View style={styles.slider} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <View style={styles.track} />
      <View style={[styles.fill, { width: `${share * 100}%` }]} />
      <View style={[styles.knob, { left: `${share * 100}%` }]} accessible={false} />
      <View style={styles.stops}>
        {SIZES.map((size) => (
          <Pressable
            key={size}
            onPress={() => onChange(size)}
            accessibilityRole="radio"
            accessibilityLabel={t(`m.accessibility.${size}`)}
            accessibilityState={{ selected: size === value }}
            aria-checked={size === value}
            style={styles.stop}
          />
        ))}
      </View>
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  sizeCard: { paddingHorizontal: 10, paddingTop: 14, paddingBottom: 12, borderWidth: 0, gap: 8 },
  preview: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  slider: { height: 32, justifyContent: 'center', marginHorizontal: 8 },
  track: { position: 'absolute', left: 0, right: 0, height: 7, borderRadius: 4, backgroundColor: identityColors.captionGrey },
  fill: { position: 'absolute', left: 0, height: 7, borderRadius: 4, backgroundColor: colors.primary },
  knob: { position: 'absolute', width: 14, height: 14, marginLeft: -7, borderRadius: 7, backgroundColor: colors.primary },
  stops: { position: 'absolute', left: -22, right: -22, top: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between' },
  stop: { width: 44, height: 32 },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
});
