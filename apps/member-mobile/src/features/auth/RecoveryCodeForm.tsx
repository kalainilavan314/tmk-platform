import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, Notice, TextField, useApiAction } from '@my-people/mobile-ui';

import { Card, IconRow, IconTile, Panel, TextAction } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

import { AccountNumberField, accountNumberReady, EMPTY_ACCOUNT, readAccountNumber, type AccountText } from './AccountNumberField';
import { accountNumber } from './IdRouteFields';

type Stage = 'request' | 'code' | 'done';

const MIN_PASSWORD = 10;

/**
 * A16's "Recovery code" tab: the ID number, then the code sent to the confirmed recovery number and a
 * new password in one step. The answer is the same whether or not the number is registered (FR-AUTH-014).
 */
export function RecoveryCodeForm({ onAssisted }: { onAssisted: () => void }) {
  const { t } = useTranslation();
  const [stage, setStage] = useState<Stage>('request');
  const [account, setAccount] = useState<AccountText>(EMPTY_ACCOUNT);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  // Kept once the code is accepted, so a rejected password can be retried without a new code.
  const [resetToken, setResetToken] = useState<string | null>(null);
  const fields = accountNumber(readAccountNumber(account));

  const request = useApiAction(async () => {
    await api().requestRecovery(fields);
    setStage('code');
  });
  const reset = useApiAction(async () => {
    let token = resetToken;
    if (!token) {
      token = (await api().verifyRecovery(fields, code.trim())).resetToken;
      setResetToken(token);
    }
    await api().resetPassword(token, password);
    setStage('done');
  });
  const failed = request.error ?? reset.error;

  const restart = () => {
    setStage('request');
    setCode('');
    setPassword('');
    setResetToken(null);
    request.clearError();
    reset.clearError();
  };

  if (stage === 'done') {
    return (
      <View style={styles.group}>
        <Notice tone="success">{t('m.recover.done')}</Notice>
        <Button label={t('m.signIn.submit')} onPress={() => router.replace('/sign-in')} />
      </View>
    );
  }

  return (
    <>
      <View style={styles.group}>
        {stage === 'code' ? <Panel tone="info">{t('m.recover.sent')}</Panel> : null}
        <AccountNumberField value={account} onChange={setAccount} editable={stage === 'request'} />
        {stage === 'code' ? (
          <>
            <TextField
              label={t('m.recover.codeLabel')}
              hint={t('m.recover.codeHint')}
              value={code}
              onChangeText={(value) => {
                setCode(value);
                setResetToken(null);
              }}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={6}
            />
            <TextField
              label={t('m.recover.newPassword')}
              placeholder={t('m.recover.passwordPlaceholder')}
              value={password}
              onChangeText={setPassword}
              secret
              autoComplete="new-password"
              textContentType="newPassword"
            />
          </>
        ) : null}
      </View>

      {failed ? <Notice tone="error">{errorMessage(t, failed)}</Notice> : null}

      {stage === 'request' ? (
        <Button
          label={t('m.recover.send')}
          busy={request.busy}
          busyLabel={t('m.common.sending')}
          disabled={!accountNumberReady(account)}
          onPress={() => void request.run()}
        />
      ) : (
        <View style={styles.group}>
          <Button
            label={t('m.recover.reset')}
            busy={reset.busy}
            busyLabel={t('m.common.saving')}
            disabled={!/^\d{6}$/.test(code.trim()) || password.length < MIN_PASSWORD}
            onPress={() => void reset.run()}
          />
          <TextAction label={t('m.recover.changeAccount')} onPress={restart} align="center" />
        </View>
      )}

      <Card style={styles.help}>
        <IconRow
          tile={<IconTile icon="people-outline" background={identityColors.infoPanel} color={identityColors.infoText} />}
          title={t('m.recover.noCodeTitle')}
          detail={t('m.recover.noCodeBody')}
        />
        <Button label={t('m.recover.requestAssisted')} variant="secondary" onPress={onAssisted} />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 16 },
  help: { borderColor: identityColors.cardEdgeStrong, padding: 20, gap: 16, backgroundColor: colors.card },
});
