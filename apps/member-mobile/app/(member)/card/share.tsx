import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { router } from 'expo-router';
import { useRef, useState, type ElementRef } from 'react';
import { Image, Platform, Pressable, Share, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, Notice, useApiQuery } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label, Pill, PlainButton } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** C04's grey wallet buttons while phone wallets are not offered yet. */
function WalletButton({ label }: { label: string }) {
  return (
    <View style={styles.wallet} accessibilityRole="button" accessibilityState={{ disabled: true }} accessibilityLabel={label}>
      <Label size={18} weight={700} color={identityColors.black}>
        {label}
      </Label>
    </View>
  );
}

/**
 * C04 Wallet and share: the phone wallets (not offered yet, as Figma marks them) and the public card,
 * which carries only the public name, member code and area; never the live code or private ID data.
 */
export default function ShareCardScreen() {
  const { t } = useTranslation();
  const card = useApiQuery(() => api().getMyCard());
  const preview = useRef<ElementRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/card'));
  const shareImage = async () => {
    if (!preview.current || busy) return;
    setFailed(false);
    setBusy(true);
    let uri: string | null = null;
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('Share sheet unavailable');
      uri = await captureRef(preview.current, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t('m.card.shareTitle') });
    } catch {
      setFailed(true);
    } finally {
      if (uri) await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
      setBusy(false);
    }
  };
  const publicCard = card.data?.available ? card.data.publicCard : null;
  const onPhone = Platform.OS !== 'web';

  return (
    <StepScreen
      title={t('m.card.walletTitle')}
      steps={0}
      current={0}
      gap={17}
      panelTop={45}
      onBack={back}
      onRefresh={card.reload}
      footer={
        publicCard ? (
          <>
            <Pressable
              disabled={!onPhone}
              onPress={() => {
                setFailed(false);
                void Share.share({ message: t('m.card.shareMessage', { name: publicCard.displayName, memberCode: publicCard.memberCode }) }).catch(() => setFailed(true));
              }}
              accessibilityRole="button"
              accessibilityState={{ disabled: !onPhone }}
              style={({ pressed }) => [styles.button, !onPhone && styles.off, pressed && styles.pressed]}>
              <Label size={18} weight={700} color={colors.onPrimary}>
                {t('m.card.sharePublic')}
              </Label>
            </Pressable>
            {onPhone ? <PlainButton label={busy ? t('m.common.saving') : t('m.card.shareImage')} onPress={() => void shareImage()} /> : null}
          </>
        ) : undefined
      }>
      <View style={styles.sectionHead}>
        <Label size={15} weight={700}>
          {t('m.card.addToWallet')}
        </Label>
        <Pill tone="grey" label={t('m.card.comingLater')} />
      </View>
      <View style={styles.wallets}>
        <WalletButton label="Apple Wallet" />
        <WalletButton label="Google Wallet" />
      </View>

      <QueryView query={card}>
        {() =>
          publicCard ? (
            <>
              <View style={styles.sectionHead}>
                <Label size={15} weight={700}>
                  {t('m.card.publicPreview')}
                </Label>
                <Label size={13}>{t('m.card.whatOthersSee')}</Label>
              </View>
              <View ref={preview} collapsable={false} style={styles.public}>
                <Image source={require('../../../assets/brand/logo.png')} style={styles.logo} resizeMode="contain" accessible={false} />
                <Label size={26} weight={700} align="center">
                  {publicCard.displayName}
                </Label>
                <View>
                  <Pill tone="green" label={t('m.card.verifiedMember')} />
                </View>
                <Label size={18} weight={700} align="center">
                  {publicCard.memberCode}
                </Label>
                {publicCard.districtName ? (
                  <Label size={15} color={colors.textMuted} align="center">
                    {publicCard.districtName}
                  </Label>
                ) : null}
                <Label size={15} color={colors.textMuted} align="center">
                  {t('m.card.noPrivateDetails')}
                </Label>
              </View>
              {!onPhone ? (
                <Label size={13} color={colors.textMuted}>
                  {t('m.card.shareMobileOnly')}
                </Label>
              ) : null}
              {failed ? <Notice tone="error">{t('m.card.shareFailed')}</Notice> : null}
            </>
          ) : card.error ? (
            <Notice tone="error">{errorMessage(t, card.error)}</Notice>
          ) : (
            <Notice tone="warning">{t('m.card.unavailableTitle')}</Notice>
          )
        }
      </QueryView>
    </StepScreen>
  );
}

const styles = figmaStyles({
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  wallets: { flexDirection: 'row', gap: 25 },
  wallet: { flex: 1, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.track },
  // C04's public card: a pale amber panel with a 2 px gold edge.
  public: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: homeColors.unreadDot,
    backgroundColor: colors.warningBackground,
  },
  logo: { width: 93, height: 93 },
  button: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  off: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
});
