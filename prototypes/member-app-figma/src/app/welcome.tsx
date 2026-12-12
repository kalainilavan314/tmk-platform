import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Check, Volume2 } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { emblem } from '@/components/MemberCard';
import { Button, Txt, ZigZag } from '@/components/ui';
import { speak, tap } from '@/components/voice';
import en from '@/i18n/en';
import ta from '@/i18n/ta';
import { useApp, type Lang } from '@/store/app';
import { colors } from '@/theme/tokens';

/**
 * A01 Welcome and language. Language is chosen before any form (BRD AUTH).
 * Both languages are shown side by side so a Tamil-only reader is never stuck.
 * No Figma frame was supplied for A01: built in the same design language.
 */
export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { lang, setLang, voiceGuide } = useApp();
  const chosen = lang ?? 'ta';
  const d = chosen === 'ta' ? ta : en;

  useEffect(() => {
    if (voiceGuide) speak(ta.voice.welcome, 'ta');
  }, [voiceGuide]);

  const pick = (l: Lang) => {
    tap();
    setLang(l);
    if (voiceGuide) speak(l === 'ta' ? ta.voice.welcome : en.voice.welcome, l);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View style={{ backgroundColor: colors.primary, paddingTop: Math.max(insets.top, 24) + 16, alignItems: 'center', paddingBottom: 18 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Listen / கேளுங்கள்"
          onPress={() => speak(d.voice.welcome, chosen)}
          style={{ position: 'absolute', right: 30, top: Math.max(insets.top, 24) + 8, width: 45, height: 41, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' }}>
          <Volume2 size={22} color={colors.white} />
        </Pressable>
        <Image source={emblem} style={{ width: 112, height: 112 }} contentFit="contain" accessibilityIgnoresInvertColors />
        <Txt size={40} weight="bold" color={colors.white} style={{ marginTop: 8 }}>
          என் மக்கள்
        </Txt>
        <Txt size={20} weight="bold" color={colors.goldLight} style={{ letterSpacing: 6 }}>
          MY PEOPLE
        </Txt>
        <Txt v="smallMedium" color={colors.white} align="center" style={{ marginTop: 6, paddingHorizontal: 30 }}>
          {d.welcome.tagline}
        </Txt>
      </View>
      <ZigZag height={28} base={colors.canvas} />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 30, paddingTop: 20, paddingBottom: Math.max(insets.bottom, 16) + 16, gap: 16 }}>
        <View>
          <Txt v="title" align="center">
            உங்கள் மொழி · Your language
          </Txt>
          <Txt v="small" color={colors.muted} align="center">
            {d.welcome.chooseLanguageHint}
          </Txt>
        </View>

        <View style={{ flexDirection: 'row', gap: 14 }}>
          <LangButton glyph="த" label="தமிழ்" sub="Tamil" on={chosen === 'ta'} onPress={() => pick('ta')} />
          <LangButton glyph="A" label="English" sub="ஆங்கிலம்" on={chosen === 'en'} onPress={() => pick('en')} />
        </View>

        <Txt v="smallSemi" color={colors.textStrong} align="center" style={{ marginTop: 4 }}>
          {d.welcome.mission}
        </Txt>

        <View style={{ gap: 12, marginTop: 8 }}>
          <Button
            label={d.welcome.join}
            onPress={() => {
              if (!lang) setLang(chosen);
              router.replace('/sign-in?mode=join');
            }}
          />
          <Button
            kind="secondary"
            label={d.welcome.signIn}
            onPress={() => {
              if (!lang) setLang(chosen);
              router.replace('/sign-in');
            }}
          />
          <Txt v="small" color={colors.muted} align="center">
            {d.welcome.help}
          </Txt>
        </View>
      </ScrollView>
    </View>
  );
}

function LangButton({ glyph, label, sub, on, onPress }: { glyph: string; label: string; sub: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      accessibilityLabel={`${label}, ${sub}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 150,
        borderRadius: 20,
        backgroundColor: colors.white,
        borderWidth: on ? 3 : 1,
        borderColor: on ? colors.primary : colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}>
      {on && (
        <View style={{ position: 'absolute', top: 10, right: 10, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Check size={16} color={colors.white} strokeWidth={3} />
        </View>
      )}
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: on ? colors.primary : colors.amberBg, borderWidth: 2, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
        <Txt size={30} weight="bold" color={on ? colors.white : colors.amberText}>
          {glyph}
        </Txt>
      </View>
      <Txt v="section" color={colors.text}>
        {label}
      </Txt>
      <Txt v="small" color={colors.muted}>
        {sub}
      </Txt>
    </Pressable>
  );
}
