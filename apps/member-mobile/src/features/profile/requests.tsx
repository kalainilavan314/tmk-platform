import Ionicons from '@expo/vector-icons/Ionicons';
import type { PrivacyRequest } from '@my-people/api-client';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, iconSize, radius, spacing } from '@my-people/design-tokens/mobile';

import {
  AppText,
  Button,
  formatDate,
  Notice,
  StatusTag,
  SurfaceCard,
  TextField,
  useApiAction,
  useLanguage,
  figmaStyles,
  px,
} from '@my-people/mobile-ui';

import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

export const DATA_ICONS = ['id-card-outline', 'key-outline', 'shield-checkmark-outline', 'people-outline'] as const;

export function RequestCard({ request }: { request: PrivacyRequest }) {
  const { t } = useTranslation();
  const language = useLanguage();
  return (
    <SurfaceCard style={styles.requestCard}>
      <View style={styles.requestHeader}>
        <View style={styles.itemIcon}>
          <Ionicons
            name={request.kind === 'copy' ? 'download-outline' : 'close-circle-outline'}
            size={px(iconSize.action)}
            color={colors.primary}
          />
        </View>
        <View style={styles.flex}>
          <AppText step="card" style={styles.requestTitle}>{t(`m.profile.kind_${request.kind}`)}</AppText>
          <AppText step="secondary" tone="muted" mono>
            {request.requestRef}
          </AppText>
        </View>
        <StatusTag
          tone={request.state === 'open' ? 'pending' : request.state === 'completed' ? 'verified' : 'error'}
          label={t(`m.profile.requestState_${request.state}`)}
        />
      </View>
      <AppText step="secondary" tone="secondary">{`${formatDate(request.createdAt, language)} → ${formatDate(request.dueAt, language)}`}</AppText>
      {request.outcomeNote ? (
        <AppText step="secondary" tone="secondary">
          {request.outcomeNote}
        </AppText>
      ) : null}
    </SurfaceCard>
  );
}

export function CopyRequest({ onSent }: { onSent: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [receipt, setReceipt] = useState<PrivacyRequest | null>(null);
  const send = useApiAction(async () => {
    setReceipt(await api().makePrivacyRequest({ kind: 'copy', note: '' }));
    onSent();
  });
  return (
    <>
      <Button label={t('m.profile.requestCopy')} variant="danger" icon="download-outline" busy={send.busy} onPress={() => void send.run()} />
      {receipt ? <Notice tone="success">{t('m.profile.requestSent', { ref: receipt.requestRef, due: formatDate(receipt.dueAt, language) })}</Notice> : null}
      {send.error ? <Notice tone="error">{errorMessage(t, send.error)}</Notice> : null}
    </>
  );
}

/** Closing the account: a code to the member's number and their password, sent as a request the DPO reviews. */
export function ClosureRequest({ onSent, startOpen = false, onCancel }: { onSent: () => void; startOpen?: boolean; onCancel?: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [open, setOpen] = useState(startOpen);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PrivacyRequest | null>(null);
  const sendCode = useApiAction(async () => {
    const result = await api().sendClosureCode();
    setDevCode(result.devCode ?? null);
  });
  const send = useApiAction(async () => {
    setReceipt(await api().makePrivacyRequest({ kind: 'closure', note: '', password, code: code.trim() }));
    setPassword('');
    setCode('');
    onSent();
  });

  if (receipt) {
    return <Notice tone="success">{t('m.profile.requestSent', { ref: receipt.requestRef, due: formatDate(receipt.dueAt, language) })}</Notice>;
  }
  if (!open) {
    return <Button label={t('m.profile.requestClosure')} variant="primary" icon="close-circle-outline" onPress={() => setOpen(true)} />;
  }
  const failed = sendCode.error ?? send.error;
  return (
    <SurfaceCard>
      <AppText step="section" accessibilityRole="header">
        {t('m.profile.requestClosure')}
      </AppText>
      <AppText step="secondary" tone="secondary">
        {t('m.profile.closureHint')}
      </AppText>
      <Button label={t('m.profile.sendCode')} variant="secondary" busy={sendCode.busy} onPress={() => void sendCode.run()} />
      {devCode ? <Notice tone="info">{t('m.profile.devCode', { code: devCode })}</Notice> : null}
      <TextField label={t('m.profile.closureCode')} value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
      <TextField label={t('m.profile.currentPassword')} value={password} onChangeText={setPassword} secret autoComplete="current-password" />
      {failed ? <Notice tone="error">{errorMessage(t, failed)}</Notice> : null}
      <Button
        label={t('m.profile.requestClosure')}
        variant="danger"
        busy={send.busy}
        busyLabel={t('m.common.sending')}
        disabled={password === '' || code.trim().length < 4}
        onPress={() => void send.run()}
      />
      <Button
        label={t('m.common.cancel')}
        variant="quiet"
        onPress={() => {
          setOpen(false);
          onCancel?.();
        }}
      />
    </SurfaceCard>
  );
}

const styles = figmaStyles({
  sectionTitle: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
  dataCard: { padding: 0, gap: 0, overflow: 'hidden' },
  item: {
    position: 'relative',
    minHeight: 112,
    padding: spacing[3],
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    overflow: 'hidden',
  },
  itemDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  itemIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.card,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCopy: { flex: 1, gap: 1, paddingRight: spacing[3] },
  itemTitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  itemBody: { fontSize: 15, lineHeight: 22 },
  actions: { gap: spacing[3] },
  emptyState: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  requestCard: { gap: spacing[3] },
  requestHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  requestTitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  flex: { flex: 1 },
});
