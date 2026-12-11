import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment, useState, type ComponentProps, type ReactNode } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, fontFamilyFor, px, textPx, useLanguage } from '@my-people/mobile-ui';

import { Card, Divider, Label } from '@/features/identity/parts';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** The 15 px bold red heading over each block (P05, P06: "Notifications", "Security", "What we keep and why"). */
export function SectionTitle({ children }: { children: string }) {
  return (
    <Label size={15} weight={700} color={colors.primary} header style={styles.section}>
      {children}
    </Label>
  );
}

/** Figma's 40 × 20 switch: red with a white knob on the right when on, grey with the knob on the left when off. */
export function FigmaSwitch({ value, onChange, label, disabled = false }: { value: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      aria-checked={value}
      hitSlop={12}
      style={[styles.switch, value ? styles.switchOn : styles.switchOff, disabled && styles.disabled]}>
      <View style={[styles.knob, value ? styles.knobOn : styles.knobOff]} />
    </Pressable>
  );
}

export type SettingRowProps = {
  title: string;
  detail?: string | null;
  /** A 39 × 38 grey tile at the start (P06's "What we keep and why" rows). */
  icon?: IconName;
  /** M11's tinted tiles (green, blue, amber); grey when not given. */
  tile?: { background: string; color: string };
  /** A switch on the right; otherwise a chevron when the row opens something. */
  toggle?: { value: boolean; onChange: (value: boolean) => void; disabled?: boolean };
  onPress?: () => void;
};

/** A row of the white settings cards: a 15 px title over an optional 13 px grey line, then a switch or a chevron. */
export function SettingRow({ title, detail, icon, tile, toggle, onPress }: SettingRowProps) {
  const body = (
    <>
      {icon ? (
        <View style={[styles.tile, tile && { backgroundColor: tile.background }]} accessible={false}>
          <Ionicons name={icon} size={px(20)} color={tile?.color ?? identityColors.sectionLabel} />
        </View>
      ) : null}
      <View style={styles.flex}>
        <Label size={15} weight={icon ? 500 : 700} color={icon || detail ? identityColors.black : colors.text}>
          {title}
        </Label>
        {detail ? (
          <Label size={13} color={colors.textMuted}>
            {detail}
          </Label>
        ) : null}
      </View>
      {toggle ? <FigmaSwitch value={toggle.value} onChange={toggle.onChange} label={title} disabled={toggle.disabled} /> : null}
      {!toggle && onPress ? <Ionicons name="chevron-forward" size={px(20)} color={colors.textSecondary} accessible={false} /> : null}
    </>
  );
  if (!toggle && onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="link"
        accessibilityLabel={detail ? `${title}, ${detail}` : title}
        style={({ pressed }) => [styles.row, icon ? styles.rowIcon : null, pressed && styles.pressed]}>
        {body}
      </Pressable>
    );
  }
  return <View style={[styles.row, icon ? styles.rowIcon : null, detail ? styles.rowDetail : null]}>{body}</View>;
}

/** A white card of setting rows with fine dividers between them. */
export function SettingsCard({ rows }: { rows: SettingRowProps[] }) {
  return (
    <Card style={styles.card}>
      {rows.map((row, index) => (
        <Fragment key={row.title}>
          {index > 0 ? <Divider /> : null}
          <SettingRow {...row} />
        </Fragment>
      ))}
    </Card>
  );
}

/** Figma's 50 px choice track (P05's English / தமிழ்): the chosen option is a white 42 px block with bold red words. */
export function Segmented<K extends string>({
  options,
  selected,
  onSelect,
  label,
}: {
  options: readonly { key: K; label: string }[];
  selected: K;
  onSelect: (key: K) => void;
  label: string;
}) {
  return (
    <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => {
        const on = option.key === selected;
        return (
          <Pressable
            key={option.key}
            onPress={() => onSelect(option.key)}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: on }}
            aria-checked={on}
            style={[styles.segment, on && styles.segmentOn]}>
            <Label size={15} weight={700} color={on ? colors.primary : identityColors.black}>
              {option.label}
            </Label>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * P02's field: a 15 px bold label over a 50 px white box with a fine edge (red while typing). A locked field
 * is grey with a padlock; `action` puts a red word such as "Verify new" on the right.
 */
export function FigmaField({
  label,
  value,
  onChangeText,
  placeholder,
  locked = false,
  action,
  maxLength,
  keyboardType,
  autoCapitalize,
  error,
  multiline = false,
  trailing,
}: {
  label: string;
  value: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  locked?: boolean;
  action?: { label: string; onPress: () => void };
  maxLength?: number;
  keyboardType?: 'default' | 'number-pad' | 'phone-pad';
  autoCapitalize?: 'none' | 'words' | 'characters';
  error?: string | null;
  /** M12 and M14's 88 px box for a few lines of text. */
  multiline?: boolean;
  /** M33's green "✓ same" pill at the right of the box. */
  trailing?: ReactNode;
}) {
  const language = useLanguage();
  const [focused, setFocused] = useState(false);
  const size = textPx(13, 18);
  const font = { fontFamily: fontFamilyFor(language, 500), ...size, ...(Platform.OS === 'web' ? { fontSize: Math.max(16, size.fontSize) } : null) };
  const editable = !locked && Boolean(onChangeText);
  return (
    <View style={styles.field}>
      <Label size={15} weight={700} color={identityColors.sectionLabel}>
        {label}
      </Label>
      <View style={[styles.box, multiline && styles.boxTall, locked && styles.boxLocked, (focused || Boolean(error)) && styles.boxFocused]}>
        {editable ? (
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={colors.border}
            accessibilityLabel={label}
            maxLength={maxLength}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            multiline={multiline}
            textAlignVertical={multiline ? 'top' : undefined}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[styles.input, multiline && styles.inputTall, font, { color: colors.text }]}
          />
        ) : (
          <Label size={13} weight={500} color={locked ? colors.textMuted : colors.text} style={styles.input}>
            {value || placeholder || ''}
          </Label>
        )}
        {trailing}
        {action ? (
          <Pressable onPress={action.onPress} accessibilityRole="button" accessibilityLabel={`${label}: ${action.label}`} hitSlop={10}>
            <Label size={13} weight={700} color={colors.primary}>
              {action.label}
            </Label>
          </Pressable>
        ) : null}
        {locked ? <Ionicons name="lock-closed-outline" size={px(20)} color={colors.textMuted} accessible={false} /> : null}
      </View>
      {error ? (
        <Label size={13} weight={500} color={colors.error}>
          {error}
        </Label>
      ) : null}
    </View>
  );
}

/**
 * M07 and M08's drop-down: the field box with a chevron; tapping it lists the choices under it, and a
 * choice closes the list. Each choice is a radio for screen readers.
 */
export function FigmaSelect<K extends string>({
  label,
  options,
  selected,
  onSelect,
  placeholder,
  error,
}: {
  label: string;
  options: readonly { key: K; label: string }[];
  /** Null until something is chosen; the placeholder shows in grey meanwhile. */
  selected: K | null;
  onSelect: (key: K) => void;
  placeholder?: string;
  error?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.key === selected);
  return (
    <View style={styles.field}>
      <Label size={15} weight={700} color={identityColors.sectionLabel}>
        {label}
      </Label>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? placeholder ?? ''}`}
        accessibilityState={{ expanded: open }}
        style={[styles.box, (open || Boolean(error)) && styles.boxFocused]}>
        <Label size={15} weight={500} color={current ? colors.text : colors.border} style={styles.input}>
          {current?.label ?? placeholder ?? ''}
        </Label>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={px(22)} color={identityColors.black} accessible={false} />
      </Pressable>
      {open ? (
        <Card style={styles.card}>
          <View accessibilityRole="radiogroup" accessibilityLabel={label}>
            {options.map((option, index) => (
              <Fragment key={option.key}>
                {index > 0 ? <Divider /> : null}
                <Pressable
                  onPress={() => {
                    onSelect(option.key);
                    setOpen(false);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: option.key === selected }}
                  aria-checked={option.key === selected}
                  style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                  <Label size={15} weight={option.key === selected ? 700 : 500} color={option.key === selected ? colors.primary : colors.text} style={styles.flex}>
                    {option.label}
                  </Label>
                  {option.key === selected ? <Ionicons name="checkmark" size={px(18)} color={colors.primary} accessible={false} /> : null}
                </Pressable>
              </Fragment>
            ))}
          </View>
        </Card>
      ) : null}
      {error ? (
        <Label size={13} weight={500} color={colors.error}>
          {error}
        </Label>
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.5 },
  section: { marginTop: 6, marginBottom: -5 },
  switch: { width: 40, height: 20, borderRadius: 10, justifyContent: 'center', paddingHorizontal: 2 },
  switchOn: { backgroundColor: colors.primary },
  switchOff: { backgroundColor: identityColors.chipEdge },
  knob: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.card },
  knobOn: { alignSelf: 'flex-end' },
  knobOff: { alignSelf: 'flex-start' },
  card: { paddingVertical: 0, paddingHorizontal: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 47, paddingHorizontal: 14, paddingVertical: 6 },
  rowDetail: { minHeight: 65 },
  rowIcon: { minHeight: 64, gap: 9, paddingHorizontal: 10 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceVariant },
  track: { flexDirection: 'row', height: 50, borderRadius: 10, padding: 4, paddingHorizontal: 7, backgroundColor: colors.track },
  segment: { flex: 1, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: colors.card },
  field: { gap: 8 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingLeft: 11,
    paddingRight: 17,
  },
  boxLocked: { backgroundColor: colors.surfaceVariant },
  boxTall: { height: 88, alignItems: 'flex-start', paddingTop: 10, paddingBottom: 10 },
  inputTall: { alignSelf: 'stretch' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 12 },
  boxFocused: { borderColor: colors.primary },
  input: { flex: 1, paddingVertical: 0 },
});
