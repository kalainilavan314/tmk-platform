import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px } from '@my-people/mobile-ui';

/** One zig or zag of the Figma edge (A01 and every red header): 15 px across, 11 px tall. */
const STEP = 15;
const TOP = 3;
const BOTTOM = 14;
const HEIGHT = 23;

/**
 * The gold zig-zag that closes the Figma design's red headers: a 23 px red band with a 2 px gold line
 * and a small brighter gold dot at each corner, repeated across the full width of any screen.
 * Decorative: screen readers skip it.
 */
export function ZigzagEdge() {
  const [width, setWidth] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  // The band's height is scaled by figmaStyles; the drawing inside it scales the same way (px).
  const step = px(STEP);
  const corners: [number, number][] = [];
  for (let x = 1, i = 0; x <= width + step; x += step, i += 1) corners.push([x, i % 2 === 0 ? px(BOTTOM) : px(TOP)]);

  return (
    <View style={styles.band} onLayout={onLayout} accessible={false} importantForAccessibility="no-hide-descendants">
      {width > 0 ? (
        <Svg width={width} height={px(HEIGHT - 4)} style={styles.svg}>
          <Polyline
            points={corners.map(([x, y]) => `${x},${y}`).join(' ')}
            fill="none"
            stroke={colors.zigzagLine}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {corners.map(([x, y]) => (
            <Circle key={x} cx={x} cy={y} r={px(1.5)} fill={colors.zigzagDot} />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  band: { height: HEIGHT, backgroundColor: colors.primary, paddingTop: 4, overflow: 'hidden' },
  svg: { position: 'absolute', top: 4, left: 0 },
});
