import Ionicons from '@expo/vector-icons/Ionicons';
import type { IssueVisibility } from '@my-people/api-client';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';

import { Label } from '@/features/identity/parts';

type Props = { value: IssueVisibility; onChange: (value: IssueVisibility) => void; disabled?: boolean };

type Option = {
  key: IssueVisibility;
  icon: ComponentProps<typeof Ionicons>['name'];
  tile: string;
  tint: string;
  label: 'visibilityTeam' | 'visibilityPublic';
  body: 'visibilityTeamBody' | 'visibilityPublicBody';
};

// Figma lists the public summary first; Team only stays the default in the draft (FR-RPT-011).
const OPTIONS: Option[] = [
  { key: 'public', icon: 'globe-outline', tile: colors.primaryContainer, tint: colors.primary, label: 'visibilityPublic', body: 'visibilityPublicBody' },
  { key: 'team', icon: 'lock-closed-outline', tile: colors.surfaceVariant, tint: colors.text, label: 'visibilityTeam', body: 'visibilityTeamBody' },
];

/**
 * Figma H08's two cards: the icon tile, the choice and what it means, and the radio on the right; the
 * chosen card has a red edge. Choosing public also says what the summary leaves out (FR-RPT-012).
 */
export function VisibilityChoice({ value, onChange, disabled = false }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={t('m.issues.visibility')}>
      {OPTIONS.map((option) => {
        const checked = value === option.key;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ checked, disabled }}
            aria-checked={checked}
            accessibilityLabel={`${t(`m.issues.${option.label}`)}. ${t(`m.issues.${option.body}`)}`}
            style={({ pressed }) => [styles.option, checked ? styles.checked : styles.unchecked, pressed && styles.pressed]}>
            <View style={[styles.tile, { backgroundColor: option.tile }]}>
              <Ionicons name={option.icon} size={19} color={option.tint} accessible={false} />
            </View>
            <View style={styles.text}>
              <Label size={15} weight={700} color={colors.text}>
                {t(`m.issues.${option.label}`)}
              </Label>
              <Label size={13} color={colors.textMuted}>
                {t(`m.issues.${option.body}`)}
              </Label>
            </View>
            <View style={[styles.radio, checked && styles.radioOn]}>{checked ? <View style={styles.radioDot} /> : null}</View>
          </Pressable>
        );
      })}
      {value === 'public' ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.issues.publicExplained')}
        </Label>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 16 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    padding: 10,
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  checked: { borderColor: colors.primary },
  unchecked: { borderColor: identityColors.cardEdgeStrong },
  pressed: { opacity: 0.85 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 1, borderColor: colors.controlBorder, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderWidth: 2, borderColor: colors.primary },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary },
});
