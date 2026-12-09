import Ionicons from '@expo/vector-icons/Ionicons';
import type { IdentityDocument, IdentityRoute } from '@my-people/api-client';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, Notice, formatDateTime, useApiAction, useLanguage, useMember, figmaStyles, px } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

import { Card, Divider, IconRow, IconTile, Label, Panel, TextAction, TickRow } from './parts';

type Props = {
  route: IdentityRoute;
  documents: IdentityDocument[];
  onBack: () => void;
  onEditDetails: () => void;
  onViewDocuments: () => void;
  onRetakeSelfie: () => void;
  onSent: () => void;
};

const tile = (icon: 'person-outline' | 'document-text-outline' | 'happy-outline') => (
  <IconTile icon={icon} background={identityColors.acceptedTile} color={colors.successText} size={22} />
);

/**
 * A09 "Review and submit": who is being verified, the photos the server holds and when the selfie
 * was taken, each with a way back to change it; the two-part declaration; then the review is sent and
 * its receipt (the reference) is issued by the server (FR-IDV-001, BR-020).
 */
export function ReviewSubmit({ route, documents, onBack, onEditDetails, onViewDocuments, onRetakeSelfie, onSent }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const member = useMember();
  const [own, setOwn] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const selfie = documents.find((document) => document.kind === 'selfie');
  const idPhotos = documents.filter((document) => document.kind !== 'selfie').length;
  const submit = useApiAction(async () => {
    await api().submitIdentityReview(route, true);
    onSent();
  });

  return (
    <StepScreen
      title={t('m.verify.reviewTitle')}
      subtitle={t('m.verify.stepCheck')}
      steps={4}
      current={4}
      gap={28}
      onBack={onBack}
      footer={
        <Button
          label={t('m.verify.submit')}
          icon="paper-plane-outline"
          busy={submit.busy}
          busyLabel={t('m.common.sending')}
          disabled={!own || !understood}
          onPress={() => void submit.run()}
        />
      }>
      <Card style={styles.summary}>
        <IconRow
          tile={tile('person-outline')}
          title={member.fullName}
          detail={route === 'nic' ? t('m.verify.nicAccount') : t('m.verify.passportAccount')}
          right={<TextAction label={t('m.verify.edit')} onPress={onEditDetails} />}
        />
        <Divider />
        <IconRow
          tile={tile('document-text-outline')}
          title={route === 'nic' ? t('m.verify.nicBoth') : t('m.verify.passport_page')}
          detail={t('m.verify.filesUploaded', { count: idPhotos })}
          right={<TextAction label={t('m.verify.view')} onPress={onViewDocuments} />}
        />
        <Divider />
        <IconRow
          tile={tile('happy-outline')}
          title={t('m.verify.liveSelfie')}
          detail={selfie ? t('m.verify.capturedAt', { when: formatDateTime(selfie.serverAckAt, language) }) : null}
          right={<TextAction label={t('m.verify.retake')} onPress={onRetakeSelfie} />}
        />
      </Card>

      <Card style={styles.declaration}>
        <Label size={16} weight={700}>
          {t('m.verify.declarationTitle')}
        </Label>
        <TickRow checked={own} onChange={setOwn} label={t('m.verify.declareOwn')} />
        <TickRow checked={understood} onChange={setUnderstood} label={t('m.verify.declareReview')} />
      </Card>

      <View style={styles.receipt}>
        <Ionicons name="receipt-outline" size={px(20)} color={identityColors.amberText} accessible={false} />
        <Label size={13} weight={500} color={colors.textMuted} align="center">
          {t('m.verify.receiptIssued')}
        </Label>
        <Label size={13} weight={500} color={colors.textMuted} align="center">
          {t('m.verify.receiptKeep')}
        </Label>
      </View>
      <Panel tone="grey">{t('m.verify.closeAfterSubmit')}</Panel>
      {submit.error ? <Notice tone="error">{errorMessage(t, submit.error)}</Notice> : null}
    </StepScreen>
  );
}

const styles = figmaStyles({
  summary: { paddingTop: 19, gap: 13 },
  declaration: { paddingLeft: 14, gap: 8, marginTop: -10 },
  receipt: {
    minHeight: 101,
    borderRadius: 15,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: identityColors.receiptEdge,
    backgroundColor: identityColors.receiptPanel,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    padding: 10,
  },
});
