import Ionicons from '@expo/vector-icons/Ionicons';
import type { SurveyAnswerValue, SurveyQuestion } from '@my-people/api-client';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, control, iconSize, identityColors, radius, spacing } from '@my-people/design-tokens/mobile';
import { AppText, Checkbox, TextField, useLocalized, figmaStyles, px } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

import { PREFER_NOT_TO_SAY } from './answers';

// The API's limit on a typed answer (surveys/rules.py TEXT_MAX).
const TEXT_MAX = 1000;
const SCALE = [1, 2, 3, 4, 5] as const;

type Props = {
  question: SurveyQuestion;
  value: SurveyAnswerValue | undefined;
  onChange: (value: SurveyAnswerValue | undefined) => void;
  label: string;
};

/**
 * One question's answer: a single choice, several choices, a 1 to 5 scale or typed text.
 * "Prefer not to say" is offered on sensitive questions only (FR-SRV-002).
 */
export function QuestionInput({ question, value, onChange, label }: Props) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const declined = value === PREFER_NOT_TO_SAY;
  const preferNot = question.sensitive ? (
    <Checkbox label={t('m.surveys.preferNotToSay')} checked={declined} onChange={(checked) => onChange(checked ? PREFER_NOT_TO_SAY : undefined)} />
  ) : null;

  if (question.kind === 'single') {
    return (
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {question.options.map((option) => (
          <Radio key={option.key} label={localized(option.en, option.ta)} checked={value === option.key} onPress={() => onChange(option.key)} />
        ))}
        {question.sensitive ? (
          <Radio label={t('m.surveys.preferNotToSay')} checked={declined} onPress={() => onChange(PREFER_NOT_TO_SAY)} />
        ) : null}
      </View>
    );
  }

  if (question.kind === 'multiple') {
    const chosen = Array.isArray(value) ? value : [];
    const toggle = (key: string, checked: boolean) => {
      const next = checked ? [...chosen, key] : chosen.filter((item) => item !== key);
      onChange(next.length > 0 ? next : undefined);
    };
    return (
      <View style={styles.group} accessibilityLabel={label}>
        <AppText step="secondary" tone="muted">
          {t('m.surveys.chooseAny')}
        </AppText>
        {question.options.map((option) => (
          <Checkbox
            key={option.key}
            label={localized(option.en, option.ta)}
            checked={chosen.includes(option.key)}
            onChange={(checked) => toggle(option.key, checked)}
          />
        ))}
        {preferNot}
      </View>
    );
  }

  if (question.kind === 'scale') {
    return (
      <View style={styles.group}>
        <AppText step="secondary" tone="muted">
          {t('m.surveys.scaleHint')}
        </AppText>
        <View style={styles.scale} accessibilityRole="radiogroup" accessibilityLabel={label}>
          {SCALE.map((number) => {
            const checked = value === number;
            return (
              <Pressable
                key={number}
                onPress={() => onChange(number)}
                accessibilityRole="radio"
                accessibilityLabel={t('m.surveys.scaleValue', { value: number })}
                accessibilityState={{ checked }}
                aria-checked={checked}
                style={[styles.scaleStep, checked ? styles.scaleChosen : styles.scaleIdle]}>
                {checked ? <Ionicons accessible={false} name="checkmark" size={px(iconSize.status)} color={colors.onBrandAccent} /> : null}
                <AppText step="card" tone={checked ? 'brandAccent' : 'default'}>
                  {String(number)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        {question.sensitive ? (
          <Radio label={t('m.surveys.preferNotToSay')} checked={declined} onPress={() => onChange(PREFER_NOT_TO_SAY)} />
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.group}>
      <TextField
        label={t('m.surveys.yourAnswer')}
        hint={t('m.surveys.textHint', { max: TEXT_MAX })}
        value={typeof value === 'string' && !declined ? value : ''}
        editable={!declined}
        multiline
        textAlignVertical="top"
        maxLength={TEXT_MAX}
        optional={!question.required}
        onChangeText={(text) => onChange(text === '' ? undefined : text)}
      />
      {preferNot}
    </View>
  );
}

/**
 * One choice of a single-choice question as Figma H14 draws it: a card with a grey ring, and once
 * chosen a red edge and a red dot.
 */
function Radio({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      aria-checked={checked}
      style={({ pressed }) => [styles.option, checked ? styles.optionOn : styles.optionOff, pressed && styles.pressed]}>
      <View style={styles.ring}>{checked ? <View style={styles.dot} /> : null}</View>
      <Label size={15} weight={600} color={identityColors.black} style={styles.flex}>
        {label}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  group: { gap: spacing[1] },
  // Figma 67:3187: 68 px cards, 16 apart; the ring 19 in, the words 15 after it.
  options: { gap: 16 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 15, minHeight: 68, paddingHorizontal: 19, paddingVertical: 9, borderRadius: 12, borderWidth: 1, backgroundColor: colors.card },
  optionOn: { borderColor: colors.primary },
  optionOff: { borderColor: identityColors.cardEdgeStrong },
  pressed: { opacity: 0.85 },
  ring: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: identityColors.radioRing, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 13, height: 13, borderRadius: 6.5, backgroundColor: colors.primary },
  flex: { flex: 1 },
  scale: { flexDirection: 'row', gap: spacing[2] },
  scaleStep: {
    flex: 1,
    flexDirection: 'row',
    gap: 2,
    minHeight: control.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    borderWidth: 1,
  },
  scaleChosen: { backgroundColor: colors.brandYellow, borderColor: colors.brandGold },
  scaleIdle: { backgroundColor: colors.card, borderColor: colors.inputBorder },
});
