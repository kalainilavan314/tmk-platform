import { Pressable, View } from 'react-native';

import { colors, identityColors } from '@my-people/design-tokens/mobile';

import { Label } from '@/features/identity/parts';
import { figmaStyles } from '@my-people/mobile-ui';

type Option<Key extends string> = { key: Key; label: string };

type Props<Key extends string> = {
  label: string;
  options: Option<Key>[];
  selected: Key;
  onSelect: (key: Key) => void;
  /** Figma's tab width and the space between tabs: H03 156 / 54, H05 98 / 39. */
  tabWidth: number;
  gap: number;
};

/**
 * Figma's tab track (H03 Notifications, H05 My area): a 50 px beige track, the chosen tab white with
 * red 15 px words, the others black. Tabs keep Figma's width and spacing and narrow on small phones.
 */
export function PanelTabs<Key extends string>({ label, options, selected, onSelect, tabWidth, gap }: Props<Key>) {
  return (
    <View style={[styles.track, { gap }]} accessibilityRole="tablist" accessibilityLabel={label}>
      {options.map((option) => {
        const active = option.key === selected;
        return (
          <Pressable
            key={option.key}
            onPress={() => onSelect(option.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.tab, { maxWidth: tabWidth }, active && styles.active]}>
            <Label size={15} weight={700} color={active ? colors.primary : identityColors.black} align="center">
              {option.label}
            </Label>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = figmaStyles({
  track: { minHeight: 50, flexDirection: 'row', alignItems: 'center', padding: 4, borderRadius: 10, backgroundColor: colors.track },
  tab: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderRadius: 5 },
  active: { backgroundColor: colors.card },
});
