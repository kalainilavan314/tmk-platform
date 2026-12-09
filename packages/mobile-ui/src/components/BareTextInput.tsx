import { Platform, TextInput, type TextInputProps } from 'react-native';
import { figmaStyles } from '../lib/figmaScale';

type Props = Omit<TextInputProps, 'accessibilityLabel' | 'aria-label' | 'accessibilityHint' | 'aria-invalid'> & {
  /** Spoken for the field; the screen draws the visible label above the box itself (WCAG 3.3.2). */
  label: string;
  hint?: string;
  invalid?: boolean;
};

/**
 * A text input for screens that draw Figma's own box around it (H07 location and description, H10
 * notes), where TextField's fixed box would not match. It still always carries a spoken label, its
 * hint and its invalid state; the screen shows the visible label and any error line.
 */
export function BareTextInput({ label, hint, invalid = false, style, ...input }: Props) {
  return (
    <TextInput
      {...input}
      accessible
      accessibilityLabel={label}
      accessibilityHint={hint}
      aria-invalid={invalid}
      style={[styles.input, style]}
    />
  );
}

const styles = figmaStyles({
  // The screen's box shows focus; on the web the browser would draw its own ring inside it too.
  input: Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {},
});
