import type { ProfileView } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useApiAction, useApiQuery, useLanguage, useSession } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label, PlainButton } from '@/features/identity/parts';
import { FigmaField } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** "RS" from "Rasa Selvam": the avatar's two initials. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/**
 * P02 Edit profile: the photo, the name we greet the member by and their mobile, then the details locked to
 * the verified ID (BR-073) and the way to ask for an area change. Figma's email and address fields are not
 * shown because the profile keeps neither; the ID number is never sent back to the app (BR-021), so the
 * date of birth stands in its place.
 */
export default function EditProfileScreen() {
  const { t } = useTranslation();
  const profile = useApiQuery(() => api().getProfile());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));
  return <QueryView query={profile}>{(data) => <Form profile={data} onBack={back} title={t('m.profile.editProfile')} />}</QueryView>;
}

function Form({ profile, onBack, title }: { profile: ProfileView; onBack: () => void; title: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { refresh } = useSession();
  const [displayName, setDisplayName] = useState(profile.displayName ?? '');
  const changed = displayName.trim() !== (profile.displayName ?? '');
  const save = useApiAction(async () => {
    await api().updateProfile({ displayName: displayName.trim() || null });
    await refresh();
    onBack();
  });
  const name = profile.displayName ?? profile.legalName;
  const area = profile.gnName ?? profile.dsName ?? profile.districtName ?? '';

  return (
    <StepScreen
      title={title}
      steps={0}
      current={0}
      panelTop={60}
      gap={14}
      onBack={onBack}
      action={
        <Pressable
          onPress={() => void save.run()}
          disabled={!changed || save.busy}
          accessibilityRole="button"
          accessibilityLabel={t('m.common.save')}
          accessibilityState={{ disabled: !changed || save.busy, busy: save.busy }}
          hitSlop={10}
          style={({ pressed }) => [styles.save, (!changed || save.busy) && styles.saveOff, pressed && styles.pressed]}>
          <Label size={18} weight={600} color={colors.primary}>
            {save.busy ? t('m.common.saving') : t('m.common.save')}
          </Label>
        </Pressable>
      }>
      <View style={styles.photoRow}>
        <View style={styles.avatar} accessible={false}>
          <Label size={24} weight={600} color={identityColors.amberText}>
            {initials(name)}
          </Label>
        </View>
        <View style={styles.flex}>
          <Label size={20} weight={600} color={identityColors.black}>
            {t('m.profile.profilePhoto')}
          </Label>
          <Pressable onPress={() => router.push('/card/photo')} accessibilityRole="link" hitSlop={10}>
            <Label size={13} color={colors.primary}>
              {t('m.profile.changePhoto')}
            </Label>
          </Pressable>
        </View>
      </View>

      <FigmaField label={t('m.profile.preferredName')} value={displayName} onChangeText={setDisplayName} placeholder={profile.legalName} maxLength={60} />
      <FigmaField
        label={t('m.profile.mobile')}
        value={profile.mobileMasked ?? ''}
        placeholder={t('m.profile.noMobile')}
        action={{ label: t('m.profile.verifyNew'), onPress: () => router.push('/profile/recovery-number') }}
      />
      {save.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, save.error)}
        </Label>
      ) : null}

      <Label size={13} weight={700} color={colors.primary} style={styles.lockedTitle} header>
        {t('m.profile.lockedFromIdentity')}
      </Label>
      <FigmaField label={t('m.profile.fullLegalName')} value={profile.legalName} locked />
      {profile.dateOfBirth ? <FigmaField label={t('m.register.dobLabel')} value={formatDate(profile.dateOfBirth, language)} locked /> : null}
      {area ? <FigmaField label={t('m.profile.area')} value={area} locked /> : null}

      <View style={styles.areaButton}>
        <PlainButton label={t('m.profile.areaChange')} icon="location-outline" color={colors.text} onPress={() => router.push('/profile/area')} />
      </View>
    </StepScreen>
  );
}

const styles = figmaStyles({
  flex: { flex: 1, gap: 2 },
  pressed: { opacity: 0.7 },
  save: { minHeight: 41, justifyContent: 'center' },
  saveOff: { opacity: 0.45 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 25, marginBottom: 5 },
  avatar: {
    width: 79,
    height: 75,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: identityColors.progressGold,
    backgroundColor: identityColors.amberPanel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedTitle: { marginTop: 6 },
  areaButton: { marginTop: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 12, overflow: 'hidden' },
});
