import type { IdentityDocument, IdentityRoute } from '@my-people/api-client';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { identityColors } from '@my-people/design-tokens/mobile';
import { Button } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';

import { Card, Label, Panel, Pill, PlainButton, TextAction } from './parts';
import { UploadSlot } from './UploadSlot';

export type HelpCause = 'no_camera' | 'checks_failed' | null;

type Props = {
  route: IdentityRoute;
  documents: IdentityDocument[];
  onBack: () => void;
  onUploaded: () => void;
  onFlagged: () => void;
  onCameraDenied: () => void;
  onContinue: () => void;
  onHelp: () => void;
  /** M05 (FR-IDV-014): help comes first when the camera is refused or the checks flagged three photos. */
  helpCause: HelpCause;
};

/** M05's amber offer of help, shown above the footer when the photos keep failing or the camera is off. */
export function HelpOffer({ cause, onHelp }: { cause: HelpCause; onHelp: () => void }) {
  const { t } = useTranslation();
  if (!cause) return null;
  return (
    <Panel tone="amber">
      <View style={styles.helpBody}>
        <Label size={13} color={identityColors.amberText}>
          {cause === 'no_camera' ? t('m.verify.helpNoCamera') : t('m.verify.helpChecksFailed')}
        </Label>
        <TextAction label={t('m.verify.helpAction')} size={13} onPress={onHelp} />
      </View>
    </Panel>
  );
}

/**
 * A05 "Identity document" (NIC front and back) and A06 "Upload passport" (the identity page), one
 * upload box for each image the account's route needs. Continue opens once the server holds them all
 * (BR-020); until then its label says which side is still missing, as in Figma.
 */
export function DocumentPhotos({ route, documents, onBack, onUploaded, onFlagged, onCameraDenied, onContinue, onHelp, helpCause }: Props) {
  const { t } = useTranslation();
  const held = (kind: string) => documents.find((document) => document.kind === kind) ?? null;
  const slot = { onUploaded, onFlagged, onCameraDenied };
  const scanLines = [t('m.verify.chooseFromPhotos')];

  if (route === 'passport') {
    const page = held('passport_page');
    return (
      <StepScreen
        title={t('m.verify.passportTitle')}
        subtitle={t('m.verify.stepIdentity', { step: 3 })}
        steps={4}
        current={2}
        gap={22}
        onBack={onBack}
        footer={
          <>
            <Button label={t('m.common.continue')} disabled={!page} onPress={onContinue} />
            <PlainButton label={t('m.verify.helpAction')} onPress={onHelp} />
          </>
        }>
        <UploadSlot
          kind="passport_page"
          title={t('m.verify.passport_page')}
          received={page}
          scanTitle={t('m.verify.scanPassport')}
          scanLines={[t('m.verify.scanPassportLine'), t('m.verify.openCamera')]}
          libraryButton
          {...slot}
        />
        <Panel tone="amber">{t('m.verify.passportWarning')}</Panel>
        <HelpOffer cause={helpCause} onHelp={onHelp} />
      </StepScreen>
    );
  }

  const front = held('nic_front');
  const back = held('nic_back');
  const missing = !front ? t('m.verify.addFront') : !back ? t('m.verify.addBack') : null;
  return (
    <StepScreen
      title={t('m.verify.documentTitle')}
      subtitle={t('m.verify.stepIdentity', { step: 3 })}
      steps={4}
      current={2}
      gap={16}
      onBack={onBack}
      footer={
        <>
          <Button label={missing ?? t('m.common.continue')} disabled={missing !== null} onPress={onContinue} />
          <PlainButton label={t('m.verify.helpAction')} onPress={onHelp} />
        </>
      }>
      <UploadSlot kind="nic_front" title={t('m.verify.frontSide')} received={front} scanTitle={t('m.verify.scanFront')} scanLines={scanLines} {...slot} />
      <UploadSlot kind="nic_back" title={t('m.verify.backSide')} received={back} scanTitle={t('m.verify.scanBack')} scanLines={scanLines} {...slot} />
      <Card style={styles.tips}>
        <Label size={15} weight={700}>
          {t('m.verify.clearPhotoTitle')}
        </Label>
        <View style={styles.pills}>
          <Pill tone="green" tick label={t('m.verify.tipCorners')} />
          <Pill tone="green" tick label={t('m.verify.tipGlare')} />
          <Pill tone="green" tick label={t('m.verify.tipReadable')} />
        </View>
      </Card>
      <Panel tone="info">{t('m.verify.sharpnessNote')}</Panel>
      <HelpOffer cause={helpCause} onHelp={onHelp} />
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  tips: { borderColor: identityColors.cardEdgeStrong, paddingLeft: 17, paddingTop: 10, paddingBottom: 14, gap: 10 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  helpBody: { gap: 4 },
});
