import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { TextField, useApiAction, useSession } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { Label, RedButton } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage, problemsOf } from '@/lib/errors';

/**
 * Change password with the current one (FR-AUTH-016), opened from Settings and from M49. A new password
 * ends every session, this one too, so the app returns to sign-in.
 */
export default function PasswordScreen() {
  const { t } = useTranslation();
  const { expire } = useSession();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile/settings'));
  const change = useApiAction(async () => {
    await api().changePassword(current, next);
    await expire();
  });
  const problem = problemsOf(change.error)[0];

  return (
    <StepScreen
      title={t('m.profile.changePassword')}
      steps={0}
      current={0}
      panelTop={45}
      gap={20}
      onBack={back}
      footer={
        <RedButton
          label={t('m.profile.changePassword')}
          busy={change.busy}
          busyLabel={t('m.common.saving')}
          disabled={current === '' || next.length < 10}
          onPress={() => void change.run()}
        />
      }>
      <Label size={13} color={colors.textMuted}>
        {t('m.profile.passwordEndsSessions')}
      </Label>
      <TextField label={t('m.profile.currentPassword')} value={current} onChangeText={setCurrent} secret autoComplete="current-password" />
      <TextField
        label={t('m.profile.newPassword')}
        hint={t('m.register.passwordHint')}
        value={next}
        onChangeText={setNext}
        secret
        autoComplete="new-password"
        error={problem ? t(`m.problems.${problem}`, { defaultValue: t('m.errors.password_refused') }) : null}
      />
      {change.error && !problem ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, change.error)}
        </Label>
      ) : null}
    </StepScreen>
  );
}
