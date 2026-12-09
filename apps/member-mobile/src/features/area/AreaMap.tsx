import Ionicons from '@expo/vector-icons/Ionicons';
import type { GnOutline } from '@my-people/api-client';
import { ApiError } from '@my-people/api-client';
import * as Location from 'expo-location';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path, Rect } from 'react-native-svg';

import { colors } from '@my-people/design-tokens/mobile';
import { AppText, fontFamilyFor, useApiQuery, useLanguage, figmaStyles, px } from '@my-people/mobile-ui';

import { api } from '@/lib/api';

import type { AreaChoice } from './AreaFields';

const MAP_HEIGHT = 107;
// The chosen division fills about half the map, so its neighbours show around it.
const ZOOM_OUT = 1.8;

type Ring = number[][];

/** [longitude, latitude] rings → SVG paths, fitted round the chosen division (equirectangular). */
function project(outline: GnOutline, width: number) {
  const [west, south, east, north] = outline.bounds;
  const middleLat = (south + north) / 2;
  const xScale = Math.cos((middleLat * Math.PI) / 180);
  const spanX = Math.max((east - west) * xScale, 1e-4) * ZOOM_OUT;
  const spanY = Math.max(north - south, 1e-4) * ZOOM_OUT;
  const height = px(MAP_HEIGHT);
  const scale = Math.min(width / spanX, height / spanY);
  const centreX = ((west + east) / 2) * xScale;
  const centreY = (south + north) / 2;
  const point = ([lng, lat]: number[]) =>
    `${(width / 2 + (lng * xScale - centreX) * scale).toFixed(1)},${(height / 2 - (lat - centreY) * scale).toFixed(1)}`;
  const path = (rings: Ring[]) => rings.map((ring) => `M${ring.map(point).join('L')}Z`).join(' ');
  return { chosen: path(outline.rings), neighbours: outline.neighbours.map(path) };
}

type Props = {
  area: AreaChoice;
  /** The three codes found for the phone's position; the lists then show them. */
  onLocated: (area: AreaChoice) => void;
};

/**
 * A14's map and "Suggest from my location". The map draws the chosen GN division (red) among the
 * other divisions of its DS division, from the Survey Department's boundaries; no map service sees
 * anything. The location is read once, only on the tap, sent to the API to find the division and
 * then forgotten; the member still checks the three lists.
 */
export function AreaMap({ area, onLocated }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [width, setWidth] = useState(0);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<{ tone: 'muted' | 'error'; text: string } | null>(null);
  const outline = useApiQuery(async () => (area.gn ? api().getGnOutline(area.gn) : null), [area.gn]);
  const drawn = outline.data && width > 0 ? project(outline.data, width) : null;

  const suggest = async () => {
    setLocating(true);
    setMessage(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setMessage({ tone: 'error', text: t('m.register.locationDenied') });
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const found = await api().locateArea(position.coords.latitude, position.coords.longitude);
      onLocated({ district: found.districtCode, ds: found.dsCode, gn: found.gnCode });
      setMessage({ tone: 'muted', text: t('m.register.locationFound') });
    } catch (error) {
      const outside = error instanceof ApiError && error.code === 'not_in_area';
      setMessage({ tone: 'error', text: t(outside ? 'm.register.locationOutside' : 'm.register.locationFailed') });
    } finally {
      setLocating(false);
    }
  };

  return (
    <View style={styles.group}>
      <View
        style={styles.map}
        onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('m.register.mapLabel')}>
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
        <View style={styles.pin} pointerEvents="none">
          <Ionicons name="location" size={px(40)} color={colors.primary} />
        </View>
      </View>

      <Pressable
        onPress={() => void suggest()}
        disabled={locating}
        accessibilityRole="button"
        accessibilityState={{ busy: locating }}
        style={({ pressed }) => [styles.suggest, pressed && styles.suggestPressed]}>
        {locating ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Ionicons name="location-outline" size={px(15)} color={colors.primary} />
        )}
        <Text style={[styles.suggestText, { fontFamily: fontFamilyFor(language, 600) }]}>
          {locating ? t('m.register.locating') : t('m.register.suggestLocation')}
        </Text>
      </Pressable>
      {message ? (
        <AppText step="secondary" tone={message.tone === 'error' ? 'error' : 'muted'} accessibilityLiveRegion="polite">
          {message.text}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  group: { gap: 8 },
  map: { height: MAP_HEIGHT, borderRadius: 15, overflow: 'hidden', backgroundColor: colors.card },
  // The pin's point sits on the map's centre, where the chosen division is drawn.
  pin: { position: 'absolute', left: 0, right: 0, top: MAP_HEIGHT / 2 - 38, alignItems: 'center' },
  suggest: {
    minHeight: 50,
    borderRadius: 10,
    backgroundColor: '#FEE9E8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  suggestPressed: { backgroundColor: colors.primaryContainer },
  suggestText: { color: colors.primary, fontSize: 15 },
});
