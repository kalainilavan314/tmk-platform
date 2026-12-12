import { router } from 'expo-router';
import { Lock, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Avatar, Button, Header, Screen, Txt } from '@/components/ui';
import { tap } from '@/components/voice';
import { me } from '@/data/mock';
import { useT } from '@/i18n';
import { colors, fontFamily } from '@/theme/tokens';

/** P02 Edit profile — editable fields, and fields locked from the verified identity. */
export default function EditProfile() {
  const { t, l } = useT();
  const [name, setName] = useState('Kavitha');
  const [email, setEmail] = useState(me.email);
  const [address, setAddress] = useState('');
  const [focus, setFocus] = useState<string | null>(null);

  const save = (
    <Pressable
      accessibilityRole="button"
      hitSlop={12}
      onPress={() => {
        tap('success');
        router.back();
      }}
      style={{ alignSelf: 'center', paddingHorizontal: 4 }}>
      <Txt v="section" color={colors.primary}>
        {t('common.save')}
      </Txt>
    </Pressable>
  );

  const input = (key: string, value: string, set: (v: string) => void, placeholder?: string, right?: React.ReactNode) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 51, borderRadius: 9.5, borderWidth: focus === key ? 1.5 : 1, borderColor: focus === key ? colors.primary : colors.border, backgroundColor: colors.white, paddingHorizontal: 12, gap: 8, shadowColor: colors.primary, shadowOpacity: focus === key ? 0.25 : 0, shadowRadius: 4 }}>
      <TextInput
        value={value}
        onChangeText={set}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        onFocus={() => setFocus(key)}
        onBlur={() => setFocus(null)}
        style={{ flex: 1, fontFamily: fontFamily.latin.medium, fontSize: 15, color: colors.text, minHeight: 44 }}
      />
      {right}
    </View>
  );

  const locked = (value: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 51, borderRadius: 9.5, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.segment, paddingHorizontal: 12 }}>
      <Txt v="small" color={colors.muted} style={{ flex: 1 }}>
        {value}
      </Txt>
      <Lock size={20} color={colors.muted} />
    </View>
  );

  const label = (s: string) => (
    <Txt v="bodyBold" color={colors.textStrong} style={{ marginBottom: -8 }}>
      {s}
    </Txt>
  );

  return (
    <Screen padTop={40} header={<Header back title={t('profile.editTitle')} right={save} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
        <Avatar initials={me.initials} />
        <View>
          <Txt v="section">{t('profile.profilePhoto')}</Txt>
          <Pressable accessibilityRole="button" hitSlop={10}>
            <Txt v="small" color={colors.primary}>
              {t('profile.changePhoto')}
            </Txt>
          </Pressable>
        </View>
      </View>
      {label(t('profile.preferredName'))}
      {input('name', name, setName)}
      {label(t('profile.mobile'))}
      {input('mobile', me.mobile, () => {}, undefined, (
        <Txt v="smallBold" color={colors.primary}>
          {t('profile.verifyNew')}
        </Txt>
      ))}
      {label(t('profile.email'))}
      {input('email', email, setEmail)}
      {label(t('profile.address'))}
      {input('address', address, setAddress, t('profile.addressPlaceholder'))}
      <Txt v="smallSemi" color={colors.primary} style={{ marginTop: -6 }}>
        {t('profile.locked')}
      </Txt>
      {label(t('profile.legalName'))}
      {locked(me.name.en)}
      {label(t('profile.nic'))}
      {locked(me.nicMasked)}
      {label(t('profile.areaLabel'))}
      {locked(l(me.gn))}
      <Button kind="secondary" icon={MapPin} label={t('profile.areaChange')} />
    </Screen>
  );
}
