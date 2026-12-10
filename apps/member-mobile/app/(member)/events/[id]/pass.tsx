import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import {
  figmaStyles,
  formatDateTime,
  formatTime,
  Notice,
  px,
  QrCode,
  useApiQuery,
  useLanguage,
  useLocalized,
  useRotatingCode,
} from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { Label, Pill } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { useScanBrightness } from '@/lib/useScanBrightness';

/**
 * E08 Event pass: a white card on the red page with the member's answer, the event, a live code and the
 * member's name. The code is a 60-second code bound to this event and this member (BR-060), renewed
 * before it runs out; it carries no personal data. Brightness goes up while the pass is open.
 */
export default function EventPassScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const { id } = useLocalSearchParams<{ id: string }>();
  const pass = useApiQuery(() => api().getEventPass(id), [id]);
  const profile = useApiQuery(() => api().getProfile());
  const code = useRotatingCode(() => api().getEventPassCode(id), pass.data !== undefined && !pass.data.attendedAt, [id]);
  const brightnessManual = useScanBrightness();
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/events/[id]', params: { id } }));
  const name = profile.data ? profile.data.displayName || profile.data.legalName : '';

  return (
    <View style={styles.page}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel={t('m.common.back')} hitSlop={4} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Ionicons name="chevron-back" size={px(22)} color={colors.onPrimary} />
        </Pressable>
        <View style={styles.flex}>
          <Label size={22} weight={700} color={colors.onPrimary} header>
            {t('m.events.passTitle')}
          </Label>
          <Label size={13} color={colors.onPrimary}>
            {t('m.events.passSubtitle')}
          </Label>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        <QueryView query={pass}>
          {(data) => (
            <View style={styles.column}>
              <View style={styles.card}>
                <Pill tone="green" tick label={data.attendedAt ? t('m.events.attended', { time: formatDateTime(data.attendedAt, language) }) : t('m.events.going')} />
                <View style={styles.centre}>
                  <Label size={22} weight={700} color={identityColors.black} align="center">
                    {localized(data.titleEn, data.titleTa)}
                  </Label>
                  <Label size={13} color={identityColors.chipEdge} align="center">
                    {`${formatDateTime(data.startsAt, language)} · ${data.venue}`}
                  </Label>
                </View>
                {!data.attendedAt ? (
                  <View style={styles.qrBox}>
                    {code.data ? (
                      <QrCode value={code.data.code} size={150} label={t('m.events.passTitle')} />
                    ) : (
                      <Label size={13} color={colors.textMuted} align="center">
                        {t('m.events.passRefreshing')}
                      </Label>
                    )}
                  </View>
                ) : null}
                <View style={styles.centre}>
                  <Label size={22} weight={700} color={identityColors.black} align="center">
                    {name}
                  </Label>
                  <Label size={13} color={identityColors.chipEdge} align="center">
                    {t('m.events.passLine', {
                      ref: data.eventRef,
                      from: formatTime(data.checkinOpensAt, language),
                      to: formatTime(data.checkinClosesAt, language),
                    })}
                  </Label>
                </View>
                {code.error ? <Notice tone="error">{errorMessage(t, code.error)}</Notice> : null}
              </View>

              {/* Only a phone can raise brightness; a browser shows no strip rather than claim it did. */}
              {!data.attendedAt && Platform.OS !== 'web' ? (
                <View style={styles.strip}>
                  <Ionicons name="bulb-outline" size={px(22)} color={colors.onPrimary} accessible={false} />
                  <Label size={13} color={colors.onPrimary} style={styles.flex}>
                    {brightnessManual ? t('m.card.brightnessManual') : t('m.events.brightnessRaised')}
                  </Label>
                </View>
              ) : null}

              {data.meetingPoint || localized(data.instructionsEn ?? '', data.instructionsTa ?? '') ? (
                <Label size={13} color={colors.onPrimary}>
                  {[data.meetingPoint ? `${t('m.events.meetingPoint')}: ${data.meetingPoint}` : '', localized(data.instructionsEn ?? '', data.instructionsTa ?? '')]
                    .filter(Boolean)
                    .join('\n')}
                </Label>
              ) : null}
            </View>
          )}
        </QueryView>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <Pressable
          onPress={() => router.push({ pathname: '/events/[id]/rsvp', params: { id } })}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Label size={18} weight={700} color={colors.onPrimary}>
            {t('m.events.changeRsvp')}
          </Label>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.primary },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 30, paddingTop: 22, paddingBottom: 18 },
  // Figma's back tile on red: the page colour at half strength.
  back: { width: 45, height: 41, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(248, 245, 243, 0.5)' },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 30, paddingVertical: 24 },
  column: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 17 },
  card: {
    borderRadius: 24.5,
    borderWidth: 1,
    borderColor: homeColors.unreadDot,
    backgroundColor: colors.card,
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 36,
    gap: 18,
  },
  centre: { alignItems: 'center', gap: 2 },
  qrBox: {
    alignSelf: 'center',
    width: 173,
    height: 172,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: identityColors.chipEdge,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  strip: { minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, borderRadius: 10, backgroundColor: identityColors.passStrip },
  footer: { backgroundColor: colors.card, paddingHorizontal: 30, paddingTop: 30, paddingBottom: 18 },
  button: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, width: '100%', maxWidth: 382, alignSelf: 'center' },
  pressed: { opacity: 0.85 },
});
