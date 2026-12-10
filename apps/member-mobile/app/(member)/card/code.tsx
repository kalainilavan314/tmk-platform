import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, Notice, px, QrCode, useApiQuery, useRotatingCode } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { useScanBrightness } from '@/lib/useScanBrightness';

/**
 * C02 Secure code: a live signed code on Figma's dark page, never saved or shared. A gold bar counts
 * down the code's 60 seconds; "Refresh code now" asks for a new one. Brightness goes back when it closes.
 */
export default function CardCodeScreen() {
  const { t } = useTranslation();
  const code = useRotatingCode(() => api().getMyCardCode(), true);
  const card = useApiQuery(() => api().getMyCard());
  const [seconds, setSeconds] = useState(60);
  const brightnessManual = useScanBrightness();

  useEffect(() => {
    const tick = () => setSeconds(code.data ? Math.max(0, Math.ceil((Date.parse(code.data.expiresAt) - Date.now()) / 1000)) : 60);
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [code.data]);

  const activeCode = code.data && seconds > 0 && Date.parse(code.data.expiresAt) > Date.now() ? code.data.code : null;
  const remaining = Math.min(1, seconds / 60);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/card'));
  const memberLine = card.data?.memberCode ? `${card.data.memberCode} · ${t(`m.home.membership_${card.data.membershipState}`)}` : '';

  return (
    <View style={styles.page}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t('m.card.closeCode')} hitSlop={4} style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
          <Ionicons name="close" size={px(24)} color={colors.onPrimary} />
        </Pressable>
        <View style={styles.flex}>
          <Label size={22} weight={700} color={colors.onPrimary} header>
            {t('m.card.codeTitle')}
          </Label>
          <Label size={13} color={colors.onPrimary}>
            {t('m.card.codeSubtitle')}
          </Label>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
          <View style={styles.card}>
            <View style={styles.qrBox}>
              {activeCode ? (
                <QrCode value={activeCode} size={236} label={t('m.card.showCode')} />
              ) : (
                <Label size={13} color={colors.textMuted} align="center">
                  {t('m.events.passRefreshing')}
                </Label>
              )}
            </View>
            <View style={styles.centre}>
              <Label size={22} weight={700} color={identityColors.black} align="center">
                {card.data?.displayName ?? ''}
              </Label>
              <Label size={13} color={identityColors.chipEdge} align="center">
                {memberLine}
              </Label>
            </View>
            <View
              style={styles.timer}
              accessible
              accessibilityRole="timer"
              accessibilityLabel={t('m.card.codeSeconds', { seconds })}>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${remaining * 100}%` }]} />
              </View>
              <Label size={13} weight={700} color={identityColors.black} align="center">
                {t('m.card.newCodeIn', { count: seconds })}
              </Label>
            </View>
          </View>

          <View style={styles.note}>
            <Ionicons name="warning-outline" size={px(20)} color={identityColors.amberText} accessible={false} />
            <Label size={13} color={identityColors.amberText} style={styles.flex}>
              {t('m.card.codeNote')}
            </Label>
          </View>
          {brightnessManual ? <Notice tone="info">{t('m.card.brightnessManual')}</Notice> : null}
          {code.error ? <Notice tone="error">{errorMessage(t, code.error)}</Notice> : null}
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <Pressable
          onPress={code.reload}
          disabled={code.loading}
          accessibilityRole="button"
          style={({ pressed }) => [styles.refresh, pressed && styles.pressed]}>
          <Ionicons name="sync-outline" size={px(22)} color={identityColors.black} accessible={false} />
          <Label size={18} weight={700} color={identityColors.black}>
            {t('m.card.refreshCode')}
          </Label>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: identityColors.passStrip },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 30, paddingTop: 22, paddingBottom: 18 },
  // Figma's 41 × 40 close tile: the page colour at half strength.
  close: { width: 41, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(248, 245, 243, 0.5)' },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 30, paddingVertical: 24 },
  column: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 24 },
  card: {
    borderRadius: 24.5,
    borderWidth: 1,
    borderColor: homeColors.unreadDot,
    backgroundColor: colors.card,
    paddingHorizontal: 25,
    paddingTop: 42,
    paddingBottom: 38,
    gap: 22,
  },
  qrBox: {
    alignSelf: 'center',
    width: 268,
    height: 267,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: identityColors.chipEdge,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  centre: { alignItems: 'center', gap: 2 },
  timer: { gap: 14 },
  track: { height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.border },
  fill: { height: '100%', borderRadius: 4, backgroundColor: identityColors.progressGold },
  note: { minHeight: 49, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderRadius: 15, backgroundColor: identityColors.amberPanel },
  footer: { paddingHorizontal: 30, paddingTop: 16, paddingBottom: 18 },
  refresh: {
    width: '100%',
    maxWidth: 382,
    alignSelf: 'center',
    height: 50,
    borderRadius: 12,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: identityColors.progressGold,
  },
  pressed: { opacity: 0.85 },
});
