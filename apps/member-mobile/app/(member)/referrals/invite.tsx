import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, Notice, useApiAction, useApiQuery, useLanguage, figmaStyles, px } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label, PlainButton } from '@/features/identity/parts';
import { copyText, shareText, type ShareOutcome } from '@/features/referrals/copyOrShare';
import { QrCode } from '@/features/referrals/QrCode';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/**
 * H19 Invite a member, exactly as Figma draws it: the gold card with the party emblem, the member's
 * referral code and Copy code; the QR a neighbour can scan; the line that each person verifies their
 * own identity; Share invitation and See my referrals. An invitation and its opaque link are made
 * only when the member shares or taps Show QR (the owner's choice, 9 Dec 2026), so opening this screen
 * creates nothing (FR-REF-001 to 004). The invitation is in the app's language; the share sheet shows
 * its full text before it is sent. The app never asks for contacts.
 */
export default function InviteScreen() {
  const referrals = useApiQuery(() => api().getMyReferrals());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hub'));
  return (
    <FeatureQueryView feature="referrals" query={referrals}>
      {(data) => <InviteBody code={data.referralCode} onMade={referrals.reload} onBack={back} />}
    </FeatureQueryView>
  );
}

type Shared = { outcome: ShareOutcome; number: number };

function InviteBody({ code, onMade, onBack }: { code: string; onMade: () => void; onBack: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [copied, setCopied] = useState<boolean | null>(null);
  const [qr, setQr] = useState<{ url: string; number: number } | null>(null);
  const [shared, setShared] = useState<Shared | null>(null);
  const number = (n: number) => String(n).padStart(2, '0');

  const showQr = useApiAction(async () => {
    const made = await api().createInvitation(language);
    setQr({ url: made.url, number: made.number });
    onMade();
  });
  const share = useApiAction(async () => {
    setShared(null);
    const made = await api().createInvitation(language);
    const outcome = await shareText(made.preview);
    if (outcome === 'dismissed') {
      try {
        await api().cancelInvitation(made.number);
      } catch {
        // Not taken back (no connection): it stays listed as Shared, which is the safe side.
      }
    }
    setShared({ outcome, number: made.number });
    onMade();
  });
  const error = showQr.error ?? share.error;

  return (
    <StepScreen
      title={t('m.referrals.inviteTitle')}
      steps={0}
      current={0}
      panelTop={60}
      gap={16}
      onBack={onBack}
      footer={
        <>
          <Button label={t('m.referrals.shareInvitation')} icon="share-social-outline" busy={share.busy} onPress={() => void share.run()} />
          <PlainButton label={t('m.referrals.seeMyReferrals')} onPress={() => router.push('/referrals')} />
        </>
      }>
      <View style={styles.codeCard}>
        <Image source={require('../../../assets/brand/logo.png')} style={styles.logo} resizeMode="contain" accessible={false} />
        <View style={styles.codeText}>
          <Label size={15} color={colors.textMuted} align="center">
            {t('m.referrals.yourCode')}
          </Label>
          <Label size={24} weight={700} color={identityColors.black} align="center">
            {code}
          </Label>
        </View>
        <Pressable
          onPress={() => void copyText(code).then(setCopied)}
          accessibilityRole="button"
          accessibilityLabel={t('m.referrals.copyCode')}
          style={({ pressed }) => [styles.copy, pressed && styles.pressed]}>
          <Label size={11} weight={600} color={identityColors.black}>
            {copied ? t('m.referrals.copied') : t('m.referrals.copyCode')}
          </Label>
        </Pressable>
        {copied === false ? (
          <Label size={13} color={colors.error}>
            {t('m.referrals.copyFailed')}
          </Label>
        ) : null}
      </View>

      <View style={styles.qrBlock}>
        <View style={styles.qrBox}>
          {qr ? (
            <QrCode value={qr.url} size={140} label={t('m.referrals.qrLabel', { number: number(qr.number) })} />
          ) : (
            <Pressable
              onPress={() => void showQr.run()}
              disabled={showQr.busy}
              accessibilityRole="button"
              accessibilityHint={t('m.referrals.showQrHint')}
              style={({ pressed }) => [styles.showQr, pressed && styles.pressed]}>
              <Ionicons name="qr-code-outline" size={px(44)} color={identityColors.black} />
              <Label size={13} weight={700} color={colors.primary}>
                {t('m.referrals.showQr')}
              </Label>
            </Pressable>
          )}
        </View>
        <Label size={15} color={colors.textMuted} align="center">
          {t('m.referrals.scanLine')}
        </Label>
      </View>

      <View style={styles.note}>
        <Ionicons name="information-circle-outline" size={px(20)} color={homeColors.shortcutBlueIcon} />
        <Label size={13} color={homeColors.shortcutBlueIcon} style={styles.flex}>
          {t('m.referrals.ownIdentity')}
        </Label>
      </View>
      {shared ? (
        <Notice tone={shared.outcome === 'dismissed' ? 'info' : 'success'}>
          {shared.outcome === 'shared'
            ? t('m.referrals.sharedNumber', { number: number(shared.number) })
            : shared.outcome === 'copied'
              ? t('m.referrals.copiedInvitation', { number: number(shared.number) })
              : t('m.referrals.notShared')}
        </Notice>
      ) : null}
      {error ? <Notice tone="error">{errorMessage(t, error, 'referrals')}</Notice> : null}
    </StepScreen>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  // Figma 97:147: the gold card, the emblem over "Your referral code", Copy code at the bottom left.
  codeCard: {
    minHeight: 234,
    gap: 10,
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: homeColors.nextEdge,
    backgroundColor: homeColors.nextPanel,
  },
  logo: { width: 93, height: 93, alignSelf: 'center' },
  codeText: { gap: 4 },
  copy: { alignSelf: 'flex-start', height: 34, minWidth: 79, paddingHorizontal: 11, borderRadius: 10, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  // Figma 97:184: the 173 × 172 white box around the QR, the line 15 under it.
  qrBlock: { alignItems: 'center', gap: 15 },
  qrBox: { width: 173, height: 172, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  showQr: { alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', height: '100%' },
  // Figma 97:186: the light blue note.
  note: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 15, borderRadius: 15, backgroundColor: homeColors.shortcutBlue },
});
