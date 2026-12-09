import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { fontFamilyFor, useLanguage, figmaStyles, px } from '@my-people/mobile-ui';

/** The API's minimum (registration/rules.py); Figma's "8+" is the app's 10. */
export const PASSWORD_MIN = 10;

const BARS = 4;

/** What the meter counts. Only the length is required; the API also refuses common passwords and the ID number. */
function checks(password: string) {
  return {
    length: password.length >= PASSWORD_MIN,
    numbers: /\d/.test(password),
    symbols: /[^A-Za-z0-9\s]/.test(password),
    mixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
  };
}

/**
 * A03's strength meter: four bars (the first in full gold, the rest softer) and the rule chips, green
 * with a tick once met. A guide only; the server decides whether a password is accepted.
 */
export function PasswordStrength({ password }: { password: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const met = checks(password);
  const score = password === '' ? 0 : Object.values(met).filter(Boolean).length;
  const chips: { key: 'length' | 'numbers' | 'symbols'; label: string }[] = [
    { key: 'length', label: t('m.register.ruleLength', { count: PASSWORD_MIN }) },
    { key: 'numbers', label: t('m.register.ruleNumbers') },
    { key: 'symbols', label: t('m.register.ruleSymbols') },
  ];

  return (
    <View style={styles.group}>
      <View style={styles.bars} accessible accessibilityLabel={t('m.register.strength', { score, total: BARS })}>
        {Array.from({ length: BARS }, (_, index) => (
          <View
            key={index}
            style={[
              styles.bar,
              index < score && { backgroundColor: index === 0 ? colors.strengthStrong : colors.strengthSoft },
            ]}
          />
        ))}
      </View>
      <View style={styles.chips}>
        {chips.map((chip) => {
          const done = met[chip.key];
          return (
            <View
              key={chip.key}
              style={[styles.chip, done ? styles.chipDone : styles.chipOpen]}
              accessible
              accessibilityLabel={`${chip.label}: ${done ? t('m.register.ruleMet') : t('m.register.ruleNotMet')}`}>
              {done ? <Ionicons name="checkmark" size={px(13)} color={colors.successText} /> : null}
              <Text style={[styles.chipText, done && styles.chipTextDone, { fontFamily: fontFamilyFor(language, 500) }]}>
                {chip.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = figmaStyles({
  group: { gap: 16 },
  bars: { flexDirection: 'row', gap: 9 },
  bar: { flex: 1, height: 6, borderRadius: 20, backgroundColor: colors.border },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 24, paddingHorizontal: 11, borderRadius: 10 },
  chipDone: { backgroundColor: colors.successBackground },
  chipOpen: { backgroundColor: colors.surfaceVariant },
  chipText: { color: colors.text, fontSize: 13, lineHeight: 17 },
  chipTextDone: { color: colors.successText },
});
