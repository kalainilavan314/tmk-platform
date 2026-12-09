import Ionicons from '@expo/vector-icons/Ionicons';
import { ApiError } from '@my-people/api-client';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { AppText, CodeBoxes, TextField, fontFamilyFor, useLanguage, figmaStyles, px } from '@my-people/mobile-ui';

import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

const RESEND_SECONDS = 60; // the API allows one code a minute per number

type Props = {
  phone: string;
  onChangePhone: (phone: string) => void;
  /** Set once the code is right: the proof registration sends; null while unconfirmed. */
  proof: string | null;
  onProof: (proof: string | null) => void;
};

function clock(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * A13's mobile number and "Confirm by SMS code" box: send a code, type the six digits (or let the
 * phone fill them), and the number shows "Confirmed". Registration then makes it the recovery number.
 * Optional, so sign-up still works where SMS is not available.
 */
export function SignUpPhone({ phone, onChangePhone, proof, onProof }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const font = (weight: 500 | 600 | 700) => ({ fontFamily: fontFamilyFor(language, weight) });

  useEffect(() => {
    if (waitUntil <= Date.now()) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [waitUntil]);
  const secondsLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      const sent = await api().sendSignUpCode(phone.trim());
      setSentTo(phone.trim());
      setCode('');
      setDevCode(sent.devCode ?? null);
      setWaitUntil(Date.now() + RESEND_SECONDS * 1000);
      setNow(Date.now());
    } catch (failure) {
      const invalid = failure instanceof ApiError && failure.code === 'invalid_phone';
      setError(invalid ? t('m.register.mobileSriLankaOnly') : errorMessage(t, failure));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (typed: string) => {
    if (!sentTo) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api().confirmSignUpPhone(sentTo, typed);
      onProof(result.phoneProof);
      setSentTo(null);
      setDevCode(null);
    } catch (failure) {
      setCode('');
      setError(errorMessage(t, failure));
    } finally {
      setBusy(false);
    }
  };

  const changeNumber = () => {
    setSentTo(null);
    setCode('');
    setDevCode(null);
    setError(null);
    onProof(null);
  };

  const readyToSend = !proof && !sentTo && phone.replace(/\D/g, '').length >= 9;
  const badge = proof ? (
    <View style={styles.badge} accessible accessibilityLabel={t('m.register.confirmed')}>
      <Ionicons name="checkmark" size={px(13)} color={colors.successText} />
      <Text style={[styles.badgeText, font(600)]}>{t('m.register.confirmed')}</Text>
    </View>
  ) : readyToSend ? (
    <Pressable onPress={() => void send()} disabled={busy} accessibilityRole="button" hitSlop={10} style={styles.send}>
      {busy ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={[styles.link, font(700)]}>{t('m.register.sendCode')}</Text>}
    </Pressable>
  ) : null;

  return (
    <View style={styles.group}>
      <TextField
        label={t('m.register.mobileLabel')}
        optional
        value={phone}
        onChangeText={(text) => {
          onChangePhone(text);
          if (proof || sentTo) changeNumber();
        }}
        placeholder={t('m.register.mobilePlaceholder')}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        trailing={badge}
        error={sentTo ? null : error}
      />

      {sentTo ? (
        <View style={styles.smsBox}>
          <Text style={[styles.smsTitle, font(600)]}>{t('m.register.smsTitle')}</Text>
          <CodeBoxes
            label={t('m.register.smsTitle')}
            value={code}
            editable={!busy}
            onChangeText={(typed) => {
              setCode(typed);
              if (typed.length === 6) void confirm(typed);
            }}
          />
          {devCode ? <AppText step="secondary" tone="muted">{t('m.register.testCode', { code: devCode })}</AppText> : null}
          {error ? (
            <AppText step="secondary" tone="error" accessibilityRole="alert" accessibilityLiveRegion="polite">
              {error}
            </AppText>
          ) : null}
          <View style={styles.smsFooter}>
            {secondsLeft > 0 ? (
              <Text style={[styles.muted, font(500)]}>{t('m.register.resendIn', { time: clock(secondsLeft) })}</Text>
            ) : (
              <Pressable onPress={() => void send()} disabled={busy} accessibilityRole="button" hitSlop={10}>
                <Text style={[styles.smallLink, font(700)]}>{t('m.register.resend')}</Text>
              </Pressable>
            )}
            <Pressable onPress={changeNumber} accessibilityRole="button" hitSlop={10}>
              <Text style={[styles.smallLink, font(700)]}>{t('m.register.changeNumber')}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  group: { gap: 26 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 24,
    paddingHorizontal: 9,
    borderRadius: 10,
    backgroundColor: colors.successBackground,
  },
  badgeText: { color: colors.successText, fontSize: 13 },
  send: { minHeight: 32, justifyContent: 'center' },
  link: { color: colors.primary, fontSize: 13 },
  smsBox: {
    gap: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.zigzagDot,
    backgroundColor: '#FFF8E1',
    paddingTop: 13,
    paddingBottom: 10,
    paddingHorizontal: 10,
  },
  smsTitle: { color: '#000000', fontSize: 15, lineHeight: 21 },
  smsFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: -2 },
  muted: { color: colors.textMuted, fontSize: 13 },
  smallLink: { color: colors.primary, fontSize: 13 },
});
