import type { GnOutline } from '@my-people/api-client';
import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { colors } from '@my-people/design-tokens/mobile';
import { useApiQuery, figmaStyles, px } from '@my-people/mobile-ui';

import { api } from '@/lib/api';

export const MAP_HEIGHT = 107;
// The chosen division fills under half the map, so its neighbours show around it.
const ZOOM_OUT = 2.4;
// Figma's map pin (boxicons location-blank-filled): 56 × 53, its point a little right of the centre.
const PIN_WIDTH = 55.85;
const PIN_HEIGHT = 52.86;
const PIN_LEFT = 180.52 / 379;
const PIN_TOP = 37.9;
// Where the pin's point lands inside its own box.
const PIN_POINT = { x: 22.44, y: 44.88 };
const PIN_PATH =
  'M21.4646 44.5312C21.7507 44.7525 22.1042 44.8816 22.4408 44.8816C22.7774 44.8816 23.1308 44.7709 23.417 44.5312C23.9219 44.1255 35.9556 34.6278 35.9051 22.7326C35.9051 14.5997 29.863 7.97895 22.4408 7.97895C15.0186 7.97895 8.97647 14.5997 8.97647 22.7326C8.92598 34.6278 20.9597 44.1255 21.4646 44.5312Z';

type Ring = number[][];

/**
 * [longitude, latitude] rings → SVG paths (equirectangular), the chosen division centred on `focus`:
 * where the pin points, so the pin stands where Figma draws it and still points at the division.
 */
function project(outline: GnOutline, width: number, focus: { x: number; y: number }) {
  const [west, south, east, north] = outline.bounds;
  const middleLat = (south + north) / 2;
  const xScale = Math.cos((middleLat * Math.PI) / 180);
  const spanX = Math.max((east - west) * xScale, 1e-4) * ZOOM_OUT;
  const spanY = Math.max(north - south, 1e-4) * ZOOM_OUT;
  const scale = Math.min(width / spanX, px(MAP_HEIGHT) / spanY);
  const centreX = ((west + east) / 2) * xScale;
  const centreY = (south + north) / 2;
  const point = ([lng, lat]: number[]) =>
    `${(focus.x + (lng * xScale - centreX) * scale).toFixed(1)},${(focus.y - (lat - centreY) * scale).toFixed(1)}`;
  const path = (rings: Ring[]) => rings.map((ring) => `M${ring.map(point).join('L')}Z`).join(' ');
  return { chosen: path(outline.rings), neighbours: outline.neighbours.map(path) };
}

/**
 * Figma's map box (A14, H07): the chosen GN division (red) among the other divisions of its DS
 * division, drawn from the Survey Department's boundaries, with Figma's red pin. No map service and
 * no phone location are used, so nothing about where the member is leaves the app.
 */
export function GnOutlineMap({ gnCode, label }: { gnCode: string | null; label: string }) {
  const [width, setWidth] = useState(0);
  const outline = useApiQuery(async () => (gnCode ? api().getGnOutline(gnCode) : null), [gnCode]);
  const pinLeft = width * PIN_LEFT;
  const drawn =
    outline.data && width > 0 ? project(outline.data, width, { x: pinLeft + px(PIN_POINT.x), y: px(PIN_TOP) + px(PIN_POINT.y) }) : null;

  return (
    <View
      style={styles.map}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}>
      {width > 0 ? (
        <Svg width={width} height={px(MAP_HEIGHT)}>
          <Rect x={0} y={0} width={width} height={px(MAP_HEIGHT)} fill="#EEF1EA" />
          {drawn ? (
            <>
              {drawn.neighbours.map((d, index) => (
                <Path key={index} d={d} fill="#F7F5EF" stroke="#D3D8CE" strokeWidth={1} />
              ))}
              <Path d={drawn.chosen} fill="rgba(184, 15, 22, 0.14)" stroke={colors.primary} strokeWidth={2} strokeLinejoin="round" />
            </>
          ) : null}
        </Svg>
      ) : null}
      {width > 0 ? (
        <View style={[styles.pin, { left: pinLeft }]} pointerEvents="none">
          <Svg width={px(PIN_WIDTH)} height={px(PIN_HEIGHT)} viewBox={`0 0 ${PIN_WIDTH} ${PIN_HEIGHT}`}>
            <Path d={PIN_PATH} fill={colors.primary} stroke={colors.onPrimary} strokeWidth={1.5} />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  map: { height: MAP_HEIGHT, borderRadius: 15, overflow: 'hidden', backgroundColor: colors.card },
  pin: { position: 'absolute', top: PIN_TOP },
});
