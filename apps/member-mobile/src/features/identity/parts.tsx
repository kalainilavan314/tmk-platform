import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { fontFamilyFor, useLanguage, figmaStyles, px, textPx } from '@my-people/mobile-ui';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Weight = 400 | 500 | 600 | 700;

/**
 * The small pieces the Figma identity screens (A04 to A12, A17) share: text at Figma's exact sizes,
 * the green and amber pills, the blue, amber and grey notice panels, the icon rows of the white cards,
 * the red tick box, the red text button and the round avatar of A07 and A12.
 */
export function Label({
  children,
  size,
  weight = 400,
  color = colors.text,
  align,
  style,
  header = false,
}: {
  children: ReactNode;
  size: number;
  weight?: Weight;
  color?: string;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
  header?: boolean;
}) {
  const language = useLanguage();
  return (
    <Text
      accessibilityRole={header ? 'header' : undefined}
      style={[{ fontFamily: fontFamilyFor(language, weight), ...textPx(size, Math.round(size * 1.35)), color, textAlign: align }, style]}>
      {children}
    </Text>
  );
}

const PILL = {
  green: { background: colors.successBackground, text: colors.successText },
  amber: { background: identityColors.amberPanel, text: identityColors.amberText },
  red: { background: identityColors.dangerPanel, text: identityColors.replyText },
  grey: { background: identityColors.tagGrey, text: colors.text },
  blue: { background: identityColors.infoPanel, text: identityColors.infoText },
} as const;

export type PillTone = keyof typeof PILL;

/** Figma's 24 px status pill: "✓ Clear", "Needed", "✓ Verified", "In review", "Reply", "Meeting". */
export function Pill({ tone, label, tick = false }: { tone: keyof typeof PILL; label: string; tick?: boolean }) {
  return (
    <View style={[styles.pill, { backgroundColor: PILL[tone].background }]}>
      {tick ? <Ionicons name="checkmark" size={px(12)} color={PILL[tone].text} accessible={false} /> : null}
      <Label size={13} weight={600} color={PILL[tone].text}>
        {label}
      </Label>
    </View>
  );
}

const PANEL = {
  info: { background: identityColors.infoPanel, text: identityColors.infoText, icon: 'information-circle-outline' as IconName },
  amber: { background: identityColors.amberPanel, text: identityColors.amberText, icon: 'warning-outline' as IconName },
  grey: { background: colors.surfaceVariant, text: colors.textMuted, icon: 'information-circle-outline' as IconName },
} as const;

/** The notice strips: blue information (A05, A07), amber warning (A06, A11) and grey footnote (A09, A10, A17). */
export function Panel({ tone, icon, children }: { tone: keyof typeof PANEL; icon?: IconName; children: ReactNode }) {
  const look = PANEL[tone];
  return (
    <View style={[styles.panel, tone === 'grey' ? styles.panelGrey : null, { backgroundColor: look.background }]}>
      <Ionicons name={icon ?? look.icon} size={px(tone === 'grey' ? 18 : 22)} color={look.text} accessible={false} />
      <View style={styles.flex}>
        {typeof children === 'string' ? (
          <Label size={13} color={look.text}>
            {children}
          </Label>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

/** The 39 × 38 icon tile at the start of a card row. */
export function IconTile({ icon, background, color, size = 21 }: { icon: IconName; background: string; color: string; size?: number }) {
  return (
    <View style={[styles.tile, { backgroundColor: background }]} accessible={false}>
      <Ionicons name={icon} size={px(size)} color={color} />
    </View>
  );
}

/** A card row: icon tile, a bold 15 px title over a 13 px grey line, and anything on the right. */
export function IconRow({ tile, title, detail, right }: { tile: ReactNode; title: string; detail?: string | null; right?: ReactNode }) {
  return (
    <View style={styles.row}>
      {tile}
      <View style={styles.flex}>
        <Label size={15} weight={700}>
          {title}
        </Label>
        {detail ? (
          <Label size={13} color={colors.textMuted}>
            {detail}
          </Label>
        ) : null}
      </View>
      {right}
    </View>
  );
}

/** A white card with Figma's fine edge and 15 px corners. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Divider() {
  return <View style={styles.divider} />;
}

/** Figma's filled red tick box with a 13 px grey sentence (A04, A07, A09). */
export function TickRow({ checked, onChange, label, disabled = false }: { checked: boolean; onChange: (checked: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      hitSlop={4}
      style={styles.tick}>
      <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={px(24)} color={checked ? colors.primary : colors.controlBorder} accessible={false} />
      <Label size={13} weight={500} color={colors.textMuted} style={styles.flex}>
        {label}
      </Label>
    </Pressable>
  );
}

/** A small red text action: "Edit", "View", "Retake", "I need help to get verified". */
export function TextAction({ label, onPress, size = 15, align }: { label: string; onPress: () => void; size?: number; align?: TextStyle['textAlign'] }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={10} style={({ pressed }) => [styles.textAction, pressed && styles.pressed]}>
      <Label size={size} weight={700} color={colors.primary} align={align}>
        {label}
      </Label>
    </Pressable>
  );
}

/**
 * The white 50 px button with a red label under the main button ("Use my NIC instead", "Finish later").
 * `onPage` drops the white box where Figma puts the label straight on the page (H21).
 */
export function PlainButton({
  label,
  onPress,
  icon,
  color = colors.primary,
  onPage = false,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  color?: string;
  onPage?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.plain, onPage && styles.plainOnPage, pressed && styles.plainPressed]}>
      {icon ? <Ionicons name={icon} size={px(20)} color={color} accessible={false} /> : null}
      <Label size={18} weight={700} color={color} align="center" style={styles.buttonText}>
        {label}
      </Label>
    </Pressable>
  );
}

/** Figma's 50 px red button with white 18 px words: the main action at the foot of a screen. */
export function RedButton({
  label,
  onPress,
  disabled = false,
  busy = false,
  busyLabel,
  icon,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  busyLabel?: string;
  icon?: IconName;
}) {
  const off = disabled || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy }}
      style={({ pressed }) => [styles.red, off && styles.redOff, pressed && styles.pressed]}>
      {icon ? <Ionicons name={icon} size={px(20)} color={colors.onPrimary} accessible={false} /> : null}
      <Label size={18} weight={700} color={colors.onPrimary} align="center" style={styles.buttonText}>
        {busy && busyLabel ? busyLabel : label}
      </Label>
    </Pressable>
  );
}

/** Figma's pale pink 50 px button with dark red words: "Share public card", "Sign out all other devices". */
export function SoftButton({ label, onPress, icon, disabled = false }: { label: string; onPress: () => void; icon?: IconName; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.soft, disabled && styles.redOff, pressed && styles.pressed]}>
      {icon ? <Ionicons name={icon} size={px(22)} color={identityColors.replyText} accessible={false} /> : null}
      <Label size={18} weight={700} color={identityColors.replyText} align="center" style={styles.buttonText}>
        {label}
      </Label>
    </Pressable>
  );
}

/** A07 and A12's round portrait mark: a soft red disc in a gold ring with a faint gold glow. */
export function AvatarMark() {
  return (
    <View style={styles.avatar} accessible={false}>
      <Ionicons name="person-outline" size={px(44)} color={colors.primary} />
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 24, paddingHorizontal: 9, borderRadius: 10, alignSelf: 'flex-start' },
  panel: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderRadius: 15, paddingVertical: 10, paddingLeft: 16, paddingRight: 10 },
  panelGrey: { minHeight: 45, borderRadius: 10 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 10 },
  divider: { height: 1, backgroundColor: colors.border },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 32 },
  textAction: { minHeight: 32, justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  plainOnPage: { backgroundColor: 'transparent' },
  plain: { minHeight: 50, paddingHorizontal: 16, borderRadius: 12, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  plainPressed: { backgroundColor: colors.surfaceVariant },
  red: { minHeight: 50, paddingHorizontal: 16, borderRadius: 12, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  redOff: { opacity: 0.5 },
  buttonText: { flexShrink: 1 },
  soft: { minHeight: 50, paddingHorizontal: 16, borderRadius: 12, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.updateTile },
  avatar: {
    width: 91,
    height: 89,
    borderRadius: 46,
    borderWidth: 2,
    borderColor: identityColors.cameraGuide,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    shadowColor: identityColors.cameraGuide,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
});
