import QRCode from 'qrcode';
import { useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

import { identityColors } from '@my-people/design-tokens/mobile';

/**
 * A QR code drawn on the phone from the given text (H19's invitation link): nothing is sent to an
 * outside service. Four modules of white margin, as scanners expect.
 */
export function QrCode({ value, size, label }: { value: string; size: number; label: string }) {
  const { path, count } = useMemo(() => {
    const code = QRCode.create(value, { errorCorrectionLevel: 'M' });
    const modules = code.modules.size;
    const quiet = 4;
    let d = '';
    for (let row = 0; row < modules; row += 1) {
      for (let column = 0; column < modules; column += 1) {
        if (code.modules.get(row, column)) d += `M${column + quiet} ${row + quiet}h1v1h-1z`;
      }
    }
    return { path: d, count: modules + quiet * 2 };
  }, [value]);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${count} ${count}`} accessibilityRole="image" accessibilityLabel={label}>
      <Rect width={count} height={count} fill="#FFFFFF" />
      <Path d={path} fill={identityColors.black} />
    </Svg>
  );
}
