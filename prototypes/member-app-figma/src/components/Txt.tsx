import { Text, type TextProps, type TextStyle } from 'react-native';

import { hasTamil } from '@/i18n';
import { useApp } from '@/store/app';
import { colors, fontFamily, lineHeight, type, type TypeVariant, type Weight } from '@/theme/tokens';

type Props = TextProps & {
  v?: TypeVariant;
  color?: string;
  weight?: Weight;
  size?: number;
  align?: TextStyle['textAlign'];
  children?: React.ReactNode;
};

function flatten(children: React.ReactNode): string {
  if (children == null || typeof children === 'boolean') return '';
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(flatten).join('');
  return '';
}

/**
 * The only text component in the app.
 * - Picks Anek Tamil for Tamil script and Anek Latin otherwise (as in Figma).
 * - Applies the user's large-text setting (up to 200%).
 * - Gives Tamil the taller line height it needs.
 */
export function Txt({ v = 'body', color = colors.text, weight, size, align, style, children, ...rest }: Props) {
  const scale = useApp((s) => s.textScale);
  const lang = useApp((s) => s.lang);
  const spec = type[v];
  const str = flatten(children);
  const tamil = hasTamil(str) || (lang === 'ta' && str === '');
  const fs = (size ?? spec.fontSize) * scale;
  const w = weight ?? (spec.weight as Weight);
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[
        {
          fontFamily: fontFamily[tamil ? 'tamil' : 'latin'][w],
          fontSize: tamil && fs >= 18 ? fs - 1 : fs,
          lineHeight: lineHeight(fs, tamil),
          color,
          textAlign: align,
        },
        style,
      ]}>
      {children}
    </Text>
  );
}
