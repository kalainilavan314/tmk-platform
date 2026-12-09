import type { IssueVisibility } from '@my-people/api-client';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';

import { Label } from '@/features/identity/parts';

import { GlobeIcon, LockIcon } from './ReportIcons';
import { figmaStyles, px } from '@my-people/mobile-ui';

type Props = { value: IssueVisibility; onChange: (value: IssueVisibility) => void; disabled?: boolean };

type Option = { key: IssueVisibility; icon: ReactNode; label: 'visibilityTeam' | 'visibilityPublic'; body: 'visibilityTeamBody' | 'visibilityPublicBody' };

// Figma lists the public summary first; Team only stays the default in the draft (FR-RPT-011).
const OPTIONS: Option[] = [
  { key: 'public', icon: <GlobeIcon color={colors.primary} />, label: 'visibilityPublic', body: 'visibilityPublicBody' },
  {
    key: 'team',
    icon: (
      <View style={{ width: px(39), height: px(38), borderRadius: px(10), backgroundColor: colors.surfaceVariant, alignItems: 'center', justifyContent: 'center' }}>
        <LockIcon color={colors.textSecondary} />
      </View>
    ),
    label: 'visibilityTeam',
    body: 'visibilityTeamBody',
  },
];

/**
 * Figma H08's two cards: the icon tile, the choice and what it means, and the radio on the right
 * (a grey ring, with a red dot when chosen); the chosen card has a red edge.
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
            {option.icon}
            <View style={styles.text}>
              <Label size={15} weight={700} color={identityColors.black}>
                {t(`m.issues.${option.label}`)}
              </Label>
              <Label size={13} color={colors.textMuted}>
                {t(`m.issues.${option.body}`)}
              </Label>
            </View>
            <View style={styles.radio}>{checked ? <View style={styles.radioDot} /> : null}</View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = figmaStyles({
  group: { gap: 16 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    padding: 10,
    borderRadius: 15,
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  checked: { borderColor: colors.primary, minHeight: 90 },
  unchecked: { borderColor: identityColors.cardEdgeStrong },
  pressed: { opacity: 0.85 },
  text: { flex: 1, minWidth: 0, paddingRight: 12 },
  // Figma's radio: a 19 px grey ring; the chosen one holds a 13 px red dot.
  radio: { width: 19, height: 19, borderRadius: 9.5, borderWidth: 1, borderColor: identityColors.radioRing, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 13, height: 13, borderRadius: 6.5, backgroundColor: colors.primary },
});
