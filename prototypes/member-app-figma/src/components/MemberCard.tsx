import { Image } from 'expo-image';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Circle, Path } from 'react-native-svg';

import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';
import { me } from '@/data/mock';
import { Pill, Txt, ZigZag } from './ui';

export const emblem = require('@/assets/brand/emblem.png');

/** Person silhouette used when no photo is set (Figma C01). */
export function Silhouette({ w = 88, h = 107 }: { w?: number; h?: number }) {
  return (
    <View style={{ width: w, height: h, borderRadius: 10, borderWidth: 2, borderColor: colors.gold, backgroundColor: colors.blueBg, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' }}>
      <Svg width={w * 0.8} height={h * 0.82} viewBox="0 0 70 88">
        <Circle cx={35} cy={22} r={20} fill={colors.blue} />
        <Path d="M0 88 C0 58 14 46 35 46 C56 46 70 58 70 88 Z" fill={colors.blue} />
      </Svg>
    </View>
  );
}

type Props = {
  variant?: 'active' | 'offline';
  cachedAt?: string;
};

/** The member card from Figma C01 / C03, rebuilt live so name, ID and area are real. */
export function MemberCard({ variant = 'active', cachedAt }: Props) {
  const { t, l } = useT();
  const red = variant === 'offline' ? '#A0141B' : colors.primary;
  return (
    <View
      accessible
      accessibilityLabel={`${t('appName')} ${t('card.cardLabel')}. ${l(me.name)}. ${me.memberId}. ${t('card.area')} ${l(me.area)}`}
      style={{ borderRadius: 25, borderWidth: 3, borderColor: colors.gold, backgroundColor: red, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 }}>
        <Image source={emblem} style={{ width: 52, height: 52 }} contentFit="contain" />
        <View>
          <Txt v="title" color={colors.white}>
            {t('appName')}
          </Txt>
          <Txt v="smallSemi" color={colors.goldLight}>
            {variant === 'offline' && cachedAt ? t('card.cached', { time: cachedAt }) : t('card.cardLabel')}
          </Txt>
        </View>
      </View>
      <ZigZag height={26} bg={red} />
      <View style={{ backgroundColor: colors.white, flexDirection: 'row', gap: 16, paddingHorizontal: 16, paddingVertical: 14 }}>
        <Silhouette />
        <View style={{ flex: 1, gap: 2, justifyContent: 'center' }}>
          <Txt size={20} weight="bold" color={colors.text} numberOfLines={1}>
            {me.name.en}
          </Txt>
          {variant === 'active' && (
            <Txt v="body" color={colors.muted}>
              {me.name.ta}
            </Txt>
          )}
          <Txt v="section" color={colors.text}>
            {me.memberId}
          </Txt>
          <View style={{ marginTop: 4 }}>
            {variant === 'active' ? <Pill label={t('card.activeMember')} icon /> : <Pill label={t('card.statusAsOfSync')} tint="amber" />}
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, gap: 8 }}>
        <Field label={t('card.area')} value={l(me.area)} grow />
        {variant === 'active' && <Field label={t('card.memberSince')} value={l(me.since)} />}
        <Field label={t('card.validTo')} value={l(me.validTo)} />
      </View>
    </View>
  );
}

function Field({ label, value, grow }: { label: string; value: string; grow?: boolean }) {
  return (
    <View style={grow ? { flex: 1 } : undefined}>
      <Txt v="small" color="rgba(255,255,255,0.85)">
        {label}
      </Txt>
      <Txt v="bodyBold" color={colors.white}>
        {value}
      </Txt>
    </View>
  );
}

/** QR with red finder-pattern accents as in the Figma secure-code frame. */
export function QR({ value, size = 200 }: { value: string; size?: number }) {
  return (
    <View style={{ padding: 18, borderRadius: 10, borderWidth: 1, borderColor: colors.placeholder, backgroundColor: colors.white, alignSelf: 'center' }}>
      <QRCode value={value} size={size} color="#000000" backgroundColor="#FFFFFF" ecl="M" />
    </View>
  );
}
