import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { AppText, Button, Notice, SegmentedControl, TextField, useApiAction } from '@my-people/mobile-ui';

import { Card, Label } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

import { AccountNumberField, accountNumberReady, EMPTY_ACCOUNT, readAccountNumber, type AccountText } from './AccountNumberField';
import { accountNumber } from './IdRouteFields';

type Method = 'phone' | 'email' | 'in_person';

/** A16's "Assisted recovery" tab: a reviewer in the member's area confirms who they are, with a reference to keep (FR-AUTH-017). */
export function AssistedRecoveryForm() {
  const { t } = useTranslation();
  const [account, setAccount] = useState<AccountText>(EMPTY_ACCOUNT);
  const [method, setMethod] = useState<Method>('phone');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [reference, setReference] = useState<string | null>(null);
  const contactValid =
    method === 'in_person' || (method === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.trim()) : contact.replace(/\D/g, '').length >= 9);

  const send = useApiAction(async () => {
    const result = await api().requestAssistedRecovery({
      ...accountNumber(readAccountNumber(account)),
      contactMethod: method,
      contactValue: method === 'in_person' ? null : contact.trim(),
      message: message.trim() || null,
    });
    setReference(result.reference);
  });

  if (reference) {
    return (
      <View style={styles.group}>
        <Notice tone="success">{t('m.recover.requested')}</Notice>
        <Card style={styles.reference}>
          <Label size={13} color={colors.textMuted}>
            {t('m.recover.requestReference')}
          </Label>
          <AppText step="section" mono selectable>
            {reference}
          </AppText>
          <Label size={13} color={colors.textMuted}>
            {t('m.recover.keepReference')}
          </Label>
        </Card>
        <Button label={t('m.signIn.submit')} onPress={() => router.replace('/sign-in')} />
      </View>
    );
  }

  return (
    <View style={styles.group}>
      <Label size={13} color={colors.textMuted}>
        {t('m.recover.assistedSubtitle')}
      </Label>
      <AccountNumberField value={account} onChange={setAccount} />
      <View style={styles.field}>
        <AppText step="label" tone="secondary">
          {t('m.recover.contactMethod')}
        </AppText>
        <SegmentedControl
          label={t('m.recover.contactMethod')}
          selected={method}
          onSelect={setMethod}
          options={[
            { key: 'phone', label: t('m.recover.contactPhone') },
            { key: 'email', label: t('m.recover.contactEmail') },
            { key: 'in_person', label: t('m.recover.contactInPerson') },
          ]}
        />
      </View>
      {method !== 'in_person' ? (
        <TextField
          label={method === 'email' ? t('m.recover.contactEmail') : t('m.recover.contactPhone')}
          value={contact}
          onChangeText={setContact}
          keyboardType={method === 'email' ? 'email-address' : 'phone-pad'}
          autoCapitalize="none"
        />
      ) : null}
      <TextField label={t('m.recover.message')} optional value={message} onChangeText={setMessage} multiline maxLength={500} />
      {send.error ? <Notice tone="error">{errorMessage(t, send.error)}</Notice> : null}
      <Button
        label={t('m.recover.sendRequest')}
        busy={send.busy}
        busyLabel={t('m.common.sending')}
        disabled={!accountNumberReady(account) || !contactValid}
        onPress={() => void send.run()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 16 },
  field: { gap: 8 },
  reference: { padding: 20, gap: 6 },
});
