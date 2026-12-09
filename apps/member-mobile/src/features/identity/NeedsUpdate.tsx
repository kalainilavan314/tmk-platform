import Ionicons from '@expo/vector-icons/Ionicons';
import type { IdentityDocument, IdentityDocumentKind, IdentityReview, IdentityRoute } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, Notice, useApiAction, figmaStyles, px } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

import { Card, Divider, IconRow, IconTile, Label, Panel, PlainButton } from './parts';
import { UploadSlot } from './UploadSlot';

const ROUTE_KINDS: Record<IdentityRoute, IdentityDocumentKind[]> = {
  nic: ['nic_front', 'nic_back', 'selfie'],
  passport: ['passport_page', 'selfie'],
};

type Props = {
  review: IdentityReview;
  route: IdentityRoute;
  documents: IdentityDocument[];
  assistedOpen: boolean;
  onBack: () => void;
  onUploaded: () => void;
  onFlagged: () => void;
  onCameraDenied: () => void;
  /** A requested selfie is retaken with the live camera (A08). */
  onSelfie: () => void;
  onSent: () => void;
  onHelp: () => void;
};

/**
 * A11 "One item needs updating": what the reviewer asked for and why, a box to replace each named
 * photo, the items already accepted (locked), and "Resubmit" once every named photo is new. Only the
 * named items change; the rest stays as the reviewer accepted it.
 */
export function NeedsUpdate({ review, route, documents, assistedOpen, onBack, onUploaded, onFlagged, onCameraDenied, onSelfie, onSent, onHelp }: Props) {
  const { t } = useTranslation();
  const latest = review.history[0];
  const requested = latest?.requestedItems ?? [];
  const decidedAt = latest ? Date.parse(latest.decidedAt) : 0;
  // A photo counts as replaced only if the server received it after the reviewer's request.
  const replaced = (kind: string) =>
    documents.find((document) => document.kind === kind && Date.parse(document.serverAckAt) > decidedAt) ?? null;
  const kinds = ROUTE_KINDS[route];
  const photosAsked = kinds.filter((kind) => requested.includes(kind));
  const accepted = [...kinds, 'profile_details'].filter((item) => !requested.includes(item));
  const ready = photosAsked.every((kind) => replaced(kind) !== null);
  const names = requested.map((item) => t(`m.verify.item_${item}`, { defaultValue: item })).join(', ');
  const submit = useApiAction(async () => {
    await api().submitIdentityReview(route, true);
    onSent();
  });

  return (
    <StepScreen
      title={requested.length > 1 ? t('m.verify.itemsNeedUpdating', { count: requested.length }) : t('m.verify.oneNeedsUpdating')}
      subtitle={t('m.verify.receipt', { ref: review.reviewRef })}
      steps={0}
      current={0}
      panelTop={23}
      gap={24}
      onBack={onBack}
      footer={
        <>
          <Button
            label={requested.length > 1 ? t('m.verify.resubmitItems') : t('m.verify.resubmitItem')}
            busy={submit.busy}
            busyLabel={t('m.common.sending')}
            disabled={!ready}
            onPress={() => void submit.run()}
          />
          {assistedOpen ? (
            ready ? (
              <PlainButton label={t('m.verify.askAssisted')} onPress={onHelp} />
            ) : (
              <Button label={t('m.verify.askAssisted')} onPress={onHelp} />
            )
          ) : null}
        </>
      }>
      <Panel tone="amber">
        <Label size={13} color={identityColors.amberText}>
          <Label size={13} weight={700} color={identityColors.amberText}>
            {t('m.verify.needsNewPhoto', { items: names })}
          </Label>{' '}
          {latest?.note ? latest.note : t('m.verify.restAccepted')}
        </Label>
      </Panel>

      {photosAsked.map((kind) =>
        kind === 'selfie' ? (
          <View key={kind} style={styles.asked}>
            <View style={styles.askedHeader}>
              <Label size={15} weight={700} style={styles.flex}>
                {t('m.verify.selfie')}
              </Label>
              <Label size={13} weight={700} color={identityColors.dropZoneEdge}>
                {t('m.verify.replace')}
              </Label>
            </View>
            {replaced('selfie') ? (
              <View style={[styles.box, styles.boxDone]}>
                <Ionicons name="checkmark" size={px(30)} color={colors.successText} accessible={false} />
                <Label size={15} weight={600} color={colors.successText}>
                  {t('m.verify.received')}
                </Label>
              </View>
            ) : (
              <Pressable onPress={onSelfie} accessibilityRole="button" style={({ pressed }) => [styles.box, styles.boxEmpty, pressed && styles.pressed]}>
                <Ionicons name="camera-outline" size={px(22)} color={identityColors.dropZoneEdge} accessible={false} />
                <Label size={15} weight={600} color={identityColors.dropZoneEdge}>
                  {t('m.verify.takeSelfie')}
                </Label>
                <Label size={13} weight={600} color={identityColors.dropZoneEdge}>
                  {t('m.verify.selfieAgainLine')}
                </Label>
              </Pressable>
            )}
          </View>
        ) : (
          <View key={kind} style={styles.asked}>
            <UploadSlot
              kind={kind}
              title={t(`m.verify.item_${kind}`)}
              received={replaced(kind)}
              requested
              scanTitle={t('m.verify.scanAgain')}
              scanLines={[t('m.verify.scanAgainLine'), t('m.verify.chooseFromPhotos')]}
              onUploaded={onUploaded}
              onFlagged={onFlagged}
              onCameraDenied={onCameraDenied}
            />
          </View>
        ),
      )}

      {requested.includes('profile_details') ? (
        <Card style={styles.details}>
          <Label size={15} weight={700}>
            {t('m.verify.item_profile_details')}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {t('m.verify.detailsAsked')}
          </Label>
          <PlainButton label={t('m.verify.editDetails')} onPress={() => router.push('/profile/edit')} />
        </Card>
      ) : null}

      {accepted.length > 0 ? (
        <Card style={styles.accepted}>
          {accepted.map((item, index) => (
            <View key={item} style={styles.acceptedItem}>
              {index > 0 ? <Divider /> : null}
              <IconRow
                tile={<IconTile icon="checkmark" background={identityColors.acceptedTile} color={colors.successText} size={20} />}
                title={t(`m.verify.item_${item}`)}
                detail={t('m.verify.accepted')}
                right={<Ionicons name="lock-closed-outline" size={px(18)} color={colors.textMuted} accessibilityLabel={t('m.verify.locked')} />}
              />
            </View>
          ))}
        </Card>
      ) : null}
      {submit.error ? <Notice tone="error">{errorMessage(t, submit.error)}</Notice> : null}
    </StepScreen>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  asked: { backgroundColor: identityColors.dropZone, borderRadius: 15, paddingVertical: 14, paddingHorizontal: 17, gap: 16 },
  askedHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: { minHeight: 140, borderRadius: 15, padding: 10, alignItems: 'center', justifyContent: 'center', gap: 7 },
  boxEmpty: { backgroundColor: colors.card, borderWidth: 1.5, borderStyle: 'dashed', borderColor: identityColors.dropZoneSoftEdge },
  boxDone: { backgroundColor: colors.successBackground, borderWidth: 1.5, borderColor: colors.successText },
  details: { gap: 8, padding: 14 },
  accepted: { paddingTop: 19, gap: 13 },
  acceptedItem: { gap: 13 },
  pressed: { opacity: 0.8 },
});
