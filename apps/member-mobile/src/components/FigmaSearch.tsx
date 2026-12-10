import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, TextInput, View } from 'react-native';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, fontFamilyFor, px, textPx, useLanguage } from '@my-people/mobile-ui';

/**
 * Figma's search field (E01, G01): 49 px tall, white with a fine edge and 9.5 px corners, a grey
 * magnifier and 15 px medium grey placeholder. Searching happens on submit or when the field loses focus.
 */
export function FigmaSearch({
  value,
  onChangeText,
  onSubmit,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  placeholder: string;
}) {
  const language = useLanguage();
  // Phones keep Figma's 15 px; the web needs 16 px or iOS Safari zooms in on focus.
  const size = textPx(15, 20);
  return (
    <View style={styles.box}>
      <Ionicons name="search" size={px(18)} color={identityColors.chipEdge} accessible={false} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        onBlur={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={identityColors.chipEdge}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.input, { fontFamily: fontFamilyFor(language, 500), ...size }, Platform.OS === 'web' ? { fontSize: Math.max(16, size.fontSize) } : null]}
      />
    </View>
  );
}

const styles = figmaStyles({
  box: {
    height: 49,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderRadius: 9.5,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  input: { flex: 1, height: '100%', color: colors.text, paddingVertical: 0 },
});
