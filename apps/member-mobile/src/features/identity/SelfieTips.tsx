import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { identityColors } from '@my-people/design-tokens/mobile';
import { Button } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';

import { HelpOffer, type HelpCause } from './DocumentPhotos';
import { AvatarMark, Card, Divider, IconRow, IconTile, Label, Panel, PlainButton, TickRow } from './parts';

type Props = {
  onBack: () => void;
  onOpenCamera: () => void;
  onHelp: () => void;
  helpCause: HelpCause;
};

/**
 * A07 "Before your selfie": three tips for a photo the reviewer can match to the ID, a note that the
 * phone asks for the camera only on "Open camera", and the member's agreement that the live selfie is
 * used only to verify them.
 */
export function SelfieTips({ onBack, onOpenCamera, onHelp, helpCause }: Props) {
  const { t } = useTranslation();
  const [agreed, setAgreed] = useState(false);
  const tile = (icon: 'bulb-outline' | 'eye-outline' | 'person-outline') => (
    <IconTile icon={icon} background={identityColors.amberPanel} color={identityColors.amberText} size={22} />
  );

  return (
    <StepScreen
      title={t('m.verify.selfieTitle')}
      subtitle={t('m.verify.stepSelfie')}
      steps={4}
      current={3}
      gap={24}
      onBack={onBack}
      footer={
        <>
          <Button label={t('m.verify.openCamera')} icon="camera-outline" disabled={!agreed} onPress={onOpenCamera} />
          <PlainButton label={t('m.verify.cannotSelfie')} onPress={onHelp} />
        </>
      }>
      <View style={styles.hero}>
        <AvatarMark />
        <Label size={30} weight={700} align="center" header>
          {t('m.verify.matchFace')}
        </Label>
      </View>
      <Card style={styles.tips}>
        <IconRow tile={tile('bulb-outline')} title={t('m.verify.tipLight')} detail={t('m.verify.tipLightDetail')} />
        <Divider />
        <IconRow tile={tile('eye-outline')} title={t('m.verify.tipGlasses')} detail={t('m.verify.tipGlassesDetail')} />
        <Divider />
        <IconRow tile={tile('person-outline')} title={t('m.verify.tipAlone')} detail={t('m.verify.tipAloneDetail')} />
      </Card>
      <View style={styles.after}>
        <Panel tone="info" icon="camera-outline">
          {t('m.verify.cameraWhenTapped')}
        </Panel>
        <TickRow checked={agreed} onChange={setAgreed} label={t('m.verify.selfieAgree')} />
        <HelpOffer cause={helpCause} onHelp={onHelp} />
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 20, marginTop: 18 },
  tips: { paddingHorizontal: 23, paddingVertical: 10, gap: 13 },
  after: { gap: 16 },
});
