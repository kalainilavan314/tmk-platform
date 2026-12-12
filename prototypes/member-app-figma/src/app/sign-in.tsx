import { router } from 'expo-router';
import { Eye, EyeOff, IdCard, Lock } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';

import { Button, Header, Note, Screen, Txt } from '@/components/ui';
import { tap } from '@/components/voice';
import { useT } from '@/i18n';
import { useApp } from '@/store/app';
import { colors, fontFamily } from '@/theme/tokens';

/** Old NIC: 9 digits + V/X. New NIC: 12 digits. Passport: letter + 7 digits (BRD AUTH). */
export const validId = (v: string) => /^(\d{9}[VvXx]|\d{12}|[A-Za-z]\d{7})$/.test(v.trim());

export default function SignIn() {
  const { t } = useT();
  const signIn = useApp((s) => s.signIn);
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState(false);

  const submit = () => {
    // Demo only: the real check is server-side, with one general error and a 15-minute lock after 5 tries.
    if (!validId(id) || pw.length < 10) {
      setError(true);
      return;
    }
    tap('success');
    signIn();
    router.replace('/(tabs)');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={<Header title={t('signIn.title')} subtitle={t('signIn.subtitle')} back onBack={() => router.replace('/welcome')} />}
        footer={
          <>
            <Button label={t('signIn.submit')} onPress={submit} />
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, alignItems: 'center' }}>
              <Txt v="small" color={colors.muted}>
                {t('signIn.noAccount')}
              </Txt>
              <Pressable accessibilityRole="link" onPress={() => setError(false)} hitSlop={12}>
                <Txt v="smallBold" color={colors.primary}>
                  {t('signIn.create')}
                </Txt>
              </Pressable>
            </View>
          </>
        }>
        <Field label={t('signIn.idLabel')} icon={IdCard}>
          <TextInput
            value={id}
            onChangeText={(v) => {
              setId(v.toUpperCase());
              setError(false);
            }}
            placeholder={t('signIn.idPlaceholder')}
            placeholderTextColor={colors.placeholder}
            autoCapitalize="characters"
            autoCorrect={false}
            keyboardType={Platform.OS === 'ios' ? 'default' : 'visible-password'}
            accessibilityLabel={t('signIn.idLabel')}
            style={inputStyle}
          />
        </Field>
        <Field label={t('signIn.password')} icon={Lock}>
          <TextInput
            value={pw}
            onChangeText={(v) => {
              setPw(v);
              setError(false);
            }}
            placeholder={t('signIn.passwordPlaceholder')}
            placeholderTextColor={colors.placeholder}
            secureTextEntry={!show}
            accessibilityLabel={t('signIn.password')}
            style={inputStyle}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Hide' : 'Show'} onPress={() => setShow(!show)} hitSlop={12}>
            {show ? <EyeOff size={22} color={colors.muted} /> : <Eye size={22} color={colors.muted} />}
          </Pressable>
        </Field>
        {error && (
          <View accessibilityLiveRegion="polite" style={{ backgroundColor: colors.pinkChip, borderRadius: 10, padding: 14 }}>
            <Txt v="smallSemi" color={colors.primaryDark}>
              {t('signIn.error')}
            </Txt>
          </View>
        )}
        <Pressable accessibilityRole="link" hitSlop={10} style={{ alignSelf: 'flex-end' }}>
          <Txt v="smallBold" color={colors.primary}>
            {t('signIn.forgot')}
          </Txt>
        </Pressable>
        <Note>{t('signIn.demo')}</Note>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const inputStyle = { flex: 1, fontFamily: fontFamily.latin.medium, fontSize: 17, color: colors.text, paddingVertical: 0, minHeight: 48 } as const;

function Field({ label, icon: Icon, children }: { label: string; icon: typeof IdCard; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt v="bodyBold" color={colors.textStrong}>
        {label}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 9.5, backgroundColor: colors.white, paddingHorizontal: 14, minHeight: 54 }}>
        <Icon size={22} color={colors.muted} />
        {children}
      </View>
    </View>
  );
}
