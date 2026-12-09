import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@my-people/design-tokens/mobile';
import { Button, Notice, TextField, fontFamilyFor, useApiAction, useLanguage, useSession, figmaStyles, px } from '@my-people/mobile-ui';

import { accountNumber, IdRouteFields, type IdNumber } from '@/features/auth/IdRouteFields';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/**
 * A02: sign in with the NIC, or a passport number and country, and a password. One generic error
 * (FR-AUTH-013). Laid out as the owner's Figma design (5 December 2026): a cream panel with the
 * emblem, "Welcome Back", the ID switch and fields, Forgot Password, Sign In and the attempts note;
 * "New Here? Create account" below. Figma's "Remember this device" and "Use Face ID" are not shown:
 * the app has no such features yet, and a button must not pretend to work.
 */
export default function SignInScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { start } = useSession();
  const [id, setId] = useState<IdNumber>({ route: 'nic', number: '', country: '' });
  const [password, setPassword] = useState('');
  const signIn = useApiAction(async () => {
    const account = accountNumber(id);
    const result =
      'nic' in account
        ? await api().signIn(account.nic, password)
        : await api().signInWithPassport(account.passportNumber, account.passportCountry, password);
    await start(result);
  });
  const font = (weight: 400 | 500 | 700) => ({ fontFamily: fontFamilyFor(language, weight) });

  const ready = id.number.trim().length > 0 && password.length > 0 && (id.route === 'nic' || id.country.length === 3);

  // Android already resizes the window for the keyboard; 'height' here shrank it a second time,
  // which on many phones closed the keyboard as soon as a field was tapped (nothing could be typed).
  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.select({ ios: 'padding', android: undefined })}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.panel}>
          <View style={styles.column}>
            <View style={styles.logo}>
              <View style={styles.emblem} accessible={false}>
                <View style={styles.emblemDisc} />
                <Image source={require('../../assets/brand/logo.png')} style={styles.emblemImage} resizeMode="contain" accessible={false} />
              </View>
              <Text style={[styles.welcome, font(700)]} accessibilityRole="header">
                {t('m.signIn.welcomeBack')}
              </Text>
            </View>

            <IdRouteFields value={id} onChange={setId} />
            <View style={styles.password}>
              <TextField
                label={t('m.signIn.passwordLabel')}
                value={password}
                onChangeText={setPassword}
                secret
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={() => ready && void signIn.run()}
              />
              <Pressable onPress={() => router.push('/recover')} accessibilityRole="link" hitSlop={8} style={styles.forgot}>
                <Text style={[styles.forgotText, font(700)]}>{t('m.signIn.forgot')}</Text>
              </Pressable>
            </View>

            {signIn.error ? <Notice tone="error">{errorMessage(t, signIn.error)}</Notice> : null}
            <Button
              label={t('m.signIn.submit')}
              busy={signIn.busy}
              busyLabel={t('m.common.loading')}
              disabled={!ready}
              onPress={() => void signIn.run()}
            />

            <View style={styles.lockNote}>
              <Ionicons name="lock-closed-outline" size={px(17)} color={colors.textMuted} accessibilityElementsHidden importantForAccessibility="no" />
              <Text style={[styles.lockText, font(400)]}>{t('m.signIn.lockNote')}</Text>
            </View>
          </View>
        </View>

        <SafeAreaView edges={['bottom']} style={styles.footer}>
          <Text style={[styles.newHere, font(500)]}>{t('m.signIn.newAccountPrompt')}</Text>
          <Pressable onPress={() => router.replace('/register')} accessibilityRole="link" hitSlop={8}>
            <Text style={[styles.createAccount, font(700)]}>{t('m.signIn.createAccountLink')}</Text>
          </Pressable>
        </SafeAreaView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = figmaStyles({
  flex: { flex: 1, backgroundColor: colors.card },
  scroll: { flexGrow: 1 },
  // Figma's cream panel between two fine lines, its 382 px column centred.
  panel: {
    flexGrow: 1,
    backgroundColor: colors.page,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 20,
    paddingHorizontal: 29,
  },
  column: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 26 },
  logo: { alignItems: 'center', gap: 8, marginBottom: 9 },
  emblem: { width: 93, height: 93, alignItems: 'center', justifyContent: 'center' },
  emblemDisc: { position: 'absolute', width: 90, height: 90, borderRadius: 45, backgroundColor: colors.card },
  emblemImage: { width: 93, height: 93 },
  welcome: { color: colors.text, fontSize: 30, lineHeight: 38, textAlign: 'center' },
  password: { gap: 16 },
  forgot: { alignSelf: 'flex-end', minHeight: 24, justifyContent: 'center' },
  forgotText: { color: colors.primary, fontSize: 15 },
  lockNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 60,
    borderRadius: 15,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: colors.surfaceVariant,
  },
  lockText: { flex: 1, color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  footer: { alignItems: 'center', gap: 9, paddingTop: 24, paddingBottom: 24 },
  newHere: { color: colors.textMuted, fontSize: 15 },
  createAccount: { color: colors.primary, fontSize: 20 },
});
