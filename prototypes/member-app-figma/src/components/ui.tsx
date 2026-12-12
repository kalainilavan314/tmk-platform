import { router } from 'expo-router';
import { Check, ChevronLeft, ChevronRight, Info, Volume2, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { colors, HIT, radius, space } from '@/theme/tokens';
import { Txt } from './Txt';
import { speak, tap } from './voice';

export { Txt };

/* ───────────────────────── Screen + header ───────────────────────── */

type HeaderTone = 'light' | 'red' | 'dark' | 'deep';

const toneBg: Record<HeaderTone, string> = {
  light: colors.white,
  red: colors.primary,
  dark: colors.cameraBg,
  deep: colors.primaryDeep,
};

type HeaderProps = {
  title: string;
  subtitle?: string;
  back?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  tone?: HeaderTone;
  /** Text read aloud by the voice guide. Defaults to the title. */
  voice?: string;
  /** Large tab titles (Events, My card, Gallery) have no back button. */
  large?: boolean;
};

export function Header({ title, subtitle, back, onBack, right, tone = 'light', voice, large }: HeaderProps) {
  const insets = useSafeAreaInsets();
  const { lang, t } = useT();
  const voiceOn = useApp((s) => s.voiceGuide);
  const onLight = tone === 'light';
  const fg = onLight ? colors.text : colors.white;
  const top = Math.max(insets.top, Platform.OS === 'web' ? 24 : 20) + (large ? 12 : 4);
  return (
    <View style={{ backgroundColor: toneBg[tone], paddingTop: top, paddingBottom: large ? 17 : 20, paddingHorizontal: space.screenX }}>
      <StatusBar barStyle={onLight ? 'dark-content' : 'light-content'} />
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 41 }}>
        {back && (
          <IconButton
            icon={ChevronLeft}
            label={t('common.back')}
            onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
            tone={onLight ? 'light' : 'glass'}
            style={{ marginRight: 13 }}
          />
        )}
        <View style={{ flex: 1 }}>
          <Txt v="title" color={fg} numberOfLines={2} accessibilityRole="header">
            {title}
          </Txt>
          {subtitle ? (
            <Txt v="small" color={onLight ? colors.muted : colors.white} numberOfLines={1}>
              {subtitle}
            </Txt>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginLeft: 8 }}>
          {voiceOn && (
            <IconButton
              icon={Volume2}
              label={t('common.listen')}
              tone={onLight ? 'light' : 'glass'}
              onPress={() => speak(voice ?? [title, subtitle].filter(Boolean).join('. '), lang)}
            />
          )}
          {right}
        </View>
      </View>
    </View>
  );
}

type ScreenProps = {
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  scroll?: boolean;
  /** Top padding of the content area (Figma: ~48 under tab headers). */
  padTop?: number;
  bg?: string;
  contentStyle?: StyleProp<ViewStyle>;
  /** Extra bottom space when the tab bar overlaps. */
  tabbed?: boolean;
  scrollProps?: ScrollViewProps;
};

export function Screen({ header, footer, children, scroll = true, padTop = 32, bg = colors.canvas, contentStyle, tabbed, scrollProps }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const body = [{ paddingHorizontal: space.screenX, paddingTop: padTop, paddingBottom: tabbed ? 40 : 32, gap: space.gap }, contentStyle];
  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      {header}
      <View style={{ flex: 1, backgroundColor: bg, borderTopWidth: header && bg === colors.canvas ? 1 : 0, borderColor: colors.border }}>
        {scroll ? (
          <ScrollView contentContainerStyle={body} keyboardShouldPersistTaps="handled" {...scrollProps}>
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, body]}>{children}</View>
        )}
      </View>
      {footer ? (
        <View
          style={{
            backgroundColor: colors.white,
            borderTopWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: space.screenX,
            paddingTop: 24,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
            gap: 12,
          }}>
          {footer}
        </View>
      ) : null}
    </View>
  );
}

/* ───────────────────────── Buttons ───────────────────────── */

type IconButtonProps = {
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
  tone?: 'light' | 'glass' | 'dark' | 'white';
  badge?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** 45 × 41, radius 15, #F8F5F3 — the round-square header button. */
export function IconButton({ icon: Icon, label, onPress, tone = 'light', badge, style }: IconButtonProps) {
  const bg = { light: colors.canvas, glass: 'rgba(255,255,255,0.3)', dark: colors.cameraButton, white: colors.white }[tone];
  const fg = tone === 'light' || tone === 'white' ? colors.text : colors.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={({ pressed }) => [
        { width: 45, height: 41, borderRadius: radius.iconButton, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 },
        style,
      ]}>
      <Icon size={22} color={fg} strokeWidth={2} />
      {badge && <View style={{ position: 'absolute', top: 9, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.goldLight }} />}
    </Pressable>
  );
}

type ButtonProps = {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary' | 'gold' | 'soft' | 'link' | 'muted';
  icon?: LucideIcon;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  flex?: boolean;
};

/** Primary: 50 high, radius 12, #B80F16, 18 bold white. Secondary: white, #D6CCC9 border. */
export function Button({ label, onPress, kind = 'primary', icon: Icon, disabled, style, flex }: ButtonProps) {
  const s = {
    primary: { bg: colors.primary, fg: colors.white, border: colors.primary },
    secondary: { bg: colors.white, fg: colors.textBlack, border: colors.border },
    gold: { bg: colors.gold, fg: colors.textBlack, border: colors.gold },
    soft: { bg: colors.pinkSoft, fg: colors.primaryDark, border: colors.pinkSoft },
    link: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
    muted: { bg: colors.placeholder, fg: colors.white, border: colors.placeholder },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={({ pressed }) => [
        {
          minHeight: kind === 'link' ? HIT : 50,
          borderRadius: kind === 'secondary' ? 11.5 : radius.button,
          backgroundColor: s.bg,
          borderWidth: kind === 'secondary' ? 1 : 0,
          borderColor: s.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          paddingHorizontal: 16,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        flex && { flex: 1 },
        style,
      ]}>
      {Icon && <Icon size={24} color={s.fg} strokeWidth={2} />}
      <Txt v="section" color={s.fg} align="center" style={{ flexShrink: 1 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/* ───────────────────────── Chips, segments, toggles ───────────────────────── */

/** Filter chip: 42 high, radius 14.5; selected = red fill, else white with #B6ACAF border. */
export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={{
        height: 42,
        paddingHorizontal: 16,
        borderRadius: radius.chip,
        backgroundColor: selected ? colors.primary : colors.white,
        borderWidth: selected ? 0 : 1,
        borderColor: colors.placeholder,
        justifyContent: 'center',
      }}>
      <Txt v="bodySemi" color={selected ? colors.white : colors.textBlack}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Segmented control: track #EEE7E4 radius 10, 50 high; thumb white radius 5. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ height: 50, borderRadius: radius.segment, backgroundColor: colors.segment, padding: 4, flexDirection: 'row' }} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              tap();
              onChange(o.value);
            }}
            style={{ flex: 1, borderRadius: radius.segmentThumb, backgroundColor: on ? colors.white : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            <Txt v="bodyBold" color={on ? colors.primary : colors.textBlack} numberOfLines={1}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** 40 × 20 switch: on #B80F16, off #B6ACAF, white knob. */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      hitSlop={14}
      onPress={() => {
        tap();
        onChange(!value);
      }}
      style={{ width: 40, height: 20, borderRadius: 10, backgroundColor: value ? colors.primary : colors.placeholder, justifyContent: 'center', paddingHorizontal: 2 }}>
      <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: colors.white, alignSelf: value ? 'flex-end' : 'flex-start' }} />
    </Pressable>
  );
}

export function Checkbox({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: HIT }}>
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 3,
          borderWidth: value ? 0 : 1.5,
          borderColor: colors.textStrong,
          backgroundColor: value ? colors.primary : colors.white,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {value && <Check size={14} color={colors.white} strokeWidth={3} />}
      </View>
      <Txt v="smallMedium" color={colors.muted} style={{ flex: 1 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/* ───────────────────────── Cards and rows ───────────────────────── */

/** White card, radius 14.5, 1 px #D6CCC9 border. */
export function Card({ children, style, border = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; border?: boolean }) {
  return (
    <View style={[{ backgroundColor: colors.white, borderRadius: radius.card, borderWidth: border ? 1 : 0, borderColor: colors.border, overflow: 'hidden' }, style]}>
      {children}
    </View>
  );
}

export type Tint = 'green' | 'amber' | 'pink' | 'blue' | 'grey' | 'red';
export const tints: Record<Tint, { bg: string; fg: string }> = {
  green: { bg: colors.greenSoft, fg: colors.green },
  amber: { bg: colors.amberBg, fg: colors.amberText },
  pink: { bg: colors.pinkIcon, fg: colors.primary },
  blue: { bg: colors.blueBg, fg: colors.blue },
  grey: { bg: colors.note, fg: colors.textStrong },
  red: { bg: colors.primary, fg: colors.white },
};

/** 39 × 38 radius-10 icon tile used at the start of list rows. */
export function IconTile({ icon: Icon, tint = 'green', size = 39 }: { icon: LucideIcon; tint?: Tint; size?: number }) {
  const t = tints[tint];
  return (
    <View style={{ width: size, height: size - 1, borderRadius: radius.tile, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={20} color={t.fg} strokeWidth={2} />
    </View>
  );
}

type RowProps = {
  title: string;
  sub?: string;
  icon?: LucideIcon;
  tint?: Tint;
  onPress?: () => void;
  right?: React.ReactNode;
  chevron?: boolean;
  last?: boolean;
  bold?: boolean;
};

/** List row inside a Card: icon tile, 15/500 title, 13 muted sub, chevron. */
export function Row({ title, sub, icon, tint, onPress, right, chevron = !!onPress, last, bold }: RowProps) {
  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingVertical: 12, paddingHorizontal: 11 }}>
      {icon && <IconTile icon={icon} tint={tint} />}
      <View style={{ flex: 1, paddingLeft: icon ? 0 : 3 }}>
        <Txt v={bold ? 'bodyBold' : 'body'} color={colors.textBlack}>
          {title}
        </Txt>
        {sub ? <Txt v="small" color={colors.muted}>{sub}</Txt> : null}
      </View>
      {right}
      {chevron && <ChevronRight size={22} color={colors.textStrong} />}
    </View>
  );
  return (
    <View style={!last && { borderBottomWidth: 1, borderColor: colors.border, marginHorizontal: 0 }}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[title, sub].filter(Boolean).join(', ')}
          onPress={() => {
            tap();
            onPress();
          }}
          style={({ pressed }) => ({ backgroundColor: pressed ? colors.canvas : 'transparent' })}>
          {content}
        </Pressable>
      ) : (
        content
      )}
    </View>
  );
}

/** Row with a switch on the right (settings, privacy). */
export function ToggleRow({ title, sub, value, onChange, last }: { title: string; sub?: string; value: boolean; onChange: (v: boolean) => void; last?: boolean }) {
  return <Row title={title} sub={sub} bold last={last} right={<Toggle value={value} onChange={onChange} label={title} />} />;
}

/** Status pill: 24 high, radius 10, 13/600. Colour is always paired with text. */
export function Pill({ label, tint = 'green', icon }: { label: string; tint?: 'green' | 'amber' | 'pink' | 'grey' | 'blue'; icon?: boolean }) {
  const t = {
    green: { bg: colors.greenBg, fg: colors.green },
    amber: { bg: colors.amberBg, fg: colors.amberText },
    pink: { bg: colors.pinkChip, fg: colors.primaryDark },
    grey: { bg: colors.segment, fg: colors.text },
    blue: { bg: colors.blueBg, fg: colors.blueDark },
  }[tint];
  return (
    <View style={{ alignSelf: 'flex-start', minHeight: 24, borderRadius: radius.pill, backgroundColor: t.bg, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {icon && <Check size={14} color={t.fg} strokeWidth={3} />}
      <Txt v="smallSemi" color={t.fg}>
        {label}
      </Txt>
    </View>
  );
}

/** Section label in red, 15 bold (e.g. "Notifications"). */
export function SectionLabel({ children, color = colors.primary }: { children: string; color?: string }) {
  return (
    <Txt v="bodyBold" color={color} style={{ marginBottom: -4 }}>
      {children}
    </Txt>
  );
}

/** Grey info note with an (i) icon: #F0EAE8, radius 10. */
export function Note({ children, tone = 'grey' }: { children: string; tone?: 'grey' | 'amber' | 'dark' }) {
  const t = { grey: { bg: colors.note, fg: colors.muted }, amber: { bg: colors.amberBg, fg: colors.amberText }, dark: { bg: colors.primaryDeep, fg: colors.white } }[tone];
  return (
    <View style={{ backgroundColor: t.bg, borderRadius: radius.tile, paddingHorizontal: 14, paddingVertical: 16, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Info size={20} color={t.fg} />
      <Txt v="small" color={t.fg} style={{ flex: 1 }}>
        {children}
      </Txt>
    </View>
  );
}

/* ───────────────────────── Brand pieces ───────────────────────── */

/** Gold zig-zag band with dots — the Tamil kolam-style border used under red headers. */
export function ZigZag({ height = 28, bg = colors.primary, stroke = colors.goldLight, base = colors.white }: { height?: number; bg?: string; stroke?: string; base?: string }) {
  const [w, setW] = useState(440);
  const step = 34;
  const n = Math.ceil(w / step) + 1;
  let d = `M0 ${height * 0.75}`;
  for (let i = 0; i < n; i++) d += ` L${i * step + step / 2} ${height * 0.25} L${(i + 1) * step} ${height * 0.75}`;
  return (
    <View style={{ height, backgroundColor: base }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Svg width={w} height={height}>
        <Path d={`M0 0 H${w} V${height * 0.75} H0 Z`} fill={bg} />
        <Path d={`${d} L${w} ${height} L0 ${height} Z`} fill={base} />
        <Path d={d} stroke={stroke} strokeWidth={2.2} fill="none" />
        {Array.from({ length: n }).map((_, i) => (
          <Circle key={i} cx={i * step + step / 2} cy={height * 0.25} r={2.6} fill={stroke} />
        ))}
      </Svg>
    </View>
  );
}

/** Initials avatar: amber circle with gold ring. */
export function Avatar({ initials, size = 79 }: { initials: string; size?: number }) {
  return (
    <View style={{ width: size, height: size - 4, borderRadius: size / 2, backgroundColor: colors.amberBg, borderWidth: 2, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
      <Txt size={size * 0.3} weight="semibold" color={colors.amberText}>
        {initials}
      </Txt>
    </View>
  );
}

/** Calendar badge: red month band + white day. */
export function DateBadge({ month, day, width = 132 }: { month: string; day: string; width?: number }) {
  return (
    <View style={{ width, height: 55, borderRadius: 15, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.white }}>
      <View style={{ backgroundColor: colors.primary, height: 21, alignItems: 'center', justifyContent: 'center' }}>
        <Txt v="micro" color={colors.white}>
          {month}
        </Txt>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Txt v="smallBold" color={colors.textBlack}>
          {day}
        </Txt>
      </View>
    </View>
  );
}

/** Pink image placeholder (Figma #FEE8E8) or a real image. */
export function Placeholder({ height, style, children }: { height: number; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  return <View style={[{ height, borderRadius: 15, backgroundColor: colors.pink, padding: 11, overflow: 'hidden' }, style]}>{children}</View>;
}

/** Countdown used by the secure code (60-second rotation). Calls onWrap when it restarts. */
export function useCountdown(seconds: number, onWrap?: () => void) {
  const [left, setLeft] = useState(seconds);
  const ref = useRef(seconds);
  useEffect(() => {
    const id = setInterval(() => {
      if (ref.current <= 1) {
        ref.current = seconds;
        onWrap?.();
      } else ref.current -= 1;
      setLeft(ref.current);
    }, 1000);
    return () => clearInterval(id);
  }, [seconds, onWrap]);
  const reset = () => {
    ref.current = seconds;
    setLeft(seconds);
  };
  return { left, reset };
}

export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
