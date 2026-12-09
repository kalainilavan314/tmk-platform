import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, control, iconSize, radius, spacing } from '@my-people/design-tokens/mobile';

import { useLanguage } from '../hooks/useLanguage';
import { stringsFor } from '../strings';

import { AppText } from './AppText';
import { TextField } from './TextField';
import { figmaStyles, px } from '../lib/figmaScale';

export type SelectOption = { value: string; label: string };

type Props = {
  label: string;
  value: string | null;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder: string;
  disabled?: boolean;
  error?: string | null;
};

/** A field that opens a searchable list, for the district, DS and GN lists. */
export function SelectField({ label, value, options, onChange, placeholder, disabled = false, error }: Props) {
  const text = stringsFor(useLanguage());
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const close = () => {
    setQuery('');
    setOpen(false);
  };
  const chosen = options.find((option) => option.value === value);
  const shown = query ? options.filter((option) => option.label.toLowerCase().includes(query.toLowerCase())) : options;
  const isInvalid = Boolean(error);

  return (
    <View style={styles.field}>
      <AppText step="label" tone="secondary">{label}</AppText>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessible
        accessibilityRole="combobox"
        accessibilityLabel={`${label}: ${chosen?.label ?? placeholder}`}
        accessibilityHint={error ?? undefined}
        accessibilityState={{ disabled, expanded: open }}
        aria-disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        style={[styles.box, disabled && styles.disabled, isInvalid ? styles.invalid : null]}>
        {/* Figma draws the prompt ("Select GN Division") and the choice in the same dark ink (A14). */}
        <AppText step="body" style={styles.value}>
          {chosen?.label ?? placeholder}
        </AppText>
        <Ionicons name="chevron-down" size={px(20)} color={colors.text} />
      </Pressable>
      {error ? (
        <AppText step="secondary" tone="error" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
      <Modal visible={open} animationType="slide" onRequestClose={close} accessibilityViewIsModal>
        <SafeAreaView style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <AppText step="section" accessibilityRole="header" style={styles.value}>
              {label}
            </AppText>
            <Pressable
              onPress={close}
              accessible
              accessibilityRole="button"
              accessibilityLabel={text.close}
              hitSlop={8}
              style={styles.close}>
              <Ionicons name="close" size={px(iconSize.action)} color={colors.text} />
            </Pressable>
          </View>
          {options.length > 8 ? (
            <TextField label={text.search} value={query} onChangeText={setQuery} autoCorrect={false} />
          ) : null}
          <FlatList
            data={shown}
            keyExtractor={(option) => option.value}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onChange(item.value);
                  close();
                }}
                accessible
                accessibilityRole="button"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: item.value === value }}
                aria-selected={item.value === value}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                <AppText step="body" style={styles.value}>
                  {item.label}
                </AppText>
                {item.value === value ? <Ionicons name="checkmark" size={px(iconSize.row)} color={colors.primary} /> : null}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = figmaStyles({
  field: { gap: 8 },
  box: {
    minHeight: control.input,
    minWidth: control.touchMin,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radius.input,
    backgroundColor: colors.card,
    paddingHorizontal: 10,
    paddingVertical: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  disabled: { backgroundColor: colors.surfaceVariant },
  invalid: { borderColor: colors.error },
  value: { flex: 1 },
  sheet: { flex: 1, backgroundColor: colors.page, padding: spacing.gutter, gap: spacing[3] },
  sheetHeader: { flexDirection: 'row', alignItems: 'center' },
  close: { width: control.height, height: control.height, alignItems: 'center', justifyContent: 'center' },
  option: {
    minHeight: control.height,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
  },
  pressed: { backgroundColor: colors.surfaceVariant },
});
