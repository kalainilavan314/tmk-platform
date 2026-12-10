import { type MemberCard } from '@my-people/api-client';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useState, type ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import {
  clearOfflineCard,
  figmaStyles,
  formatTime,
  Notice,
  px,
  readOfflineCard,
  saveOfflineCard,
  useApiQuery,
  useLanguage,
  useMember,
  useReloadOnFocus,
  type OfflineCardPreview,
} from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { HeaderTile, StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, Pill, PlainButton } from '@/features/identity/parts';
import { OfflineCard } from '@/features/membership/OfflineCard';
import { CARD_WIDTH, MemberIdCard } from '@/features/membership/card/MemberIdCard';
import { useLiveCardCode } from '@/features/membership/card/useLiveCardCode';
import { useRenewalOpen } from '@/features/renewal/useRenewalOpen';
import { api } from '@/lib/api';
import { errorMessage, noAnswer } from '@/lib/errors';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** While offline the card asks the server again this often (FR-CARD-009). */
const OFFLINE_RETRY_MS = 30_000;

/**
 * C01, C03, C06: the membership card, only while identity is Verified and membership Active (BR-065);
 * otherwise why not and what comes next. It never shows the NIC or passport number; the QR is a
 * 60-second opaque code.
 *
 * C03: when the server cannot answer (no connection, or a server failure), this member's card as last
 * confirmed online is shown without a code, and the screen keeps asking every 30 seconds.
 */
export default function CardScreen() {
  const { t } = useTranslation();
  const member = useMember();
  const [offline, setOffline] = useState<OfflineCardPreview | null>(null);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const card = useApiQuery(async () => {
    const current = await api().getMyCard();
    try {
      if (current.available) await saveOfflineCard(member.id, current);
      else await clearOfflineCard();
    } catch {
      // A storage failure must not hide a card the server just confirmed.
    }
    setSyncedAt(new Date().toISOString());
    return current;
  }, [member.id]);
  useReloadOnFocus(card.reload);
  const unanswered = card.error !== null && card.error !== undefined && noAnswer(card.error);
  useEffect(() => {
    if (!unanswered) return;
    const timer = setInterval(card.reload, OFFLINE_RETRY_MS);
    return () => clearInterval(timer);
  }, [unanswered, card.reload]);
  useEffect(() => {
    if (!unanswered) return;
    let active = true;
    void readOfflineCard().then((saved) => {
      if (active) setOffline(saved?.memberId === member.id ? saved : null);
    });
    return () => {
      active = false;
    };
  }, [unanswered, member.id]);

  const showOffline = unanswered && offline !== null;
  const available = card.data?.available === true && !card.error;
  const action = showOffline ? (
    <View style={styles.offlinePill}>
      <Ionicons name="cloud-offline-outline" size={px(14)} color={identityColors.amberText} accessible={false} />
      <Label size={13} weight={600} color={identityColors.amberText}>
        {t('m.card.offline')}
      </Label>
    </View>
  ) : available ? (
    <HeaderTile icon="share-social-outline" label={t('m.card.shareTitle')} onPress={() => router.push('/card/share' as Href)} />
  ) : undefined;

  return (
    <StepScreen
      title={t('m.card.myCard')}
      steps={0}
      current={0}
      gap={20}
      action={action}
      onRefresh={card.reload}
      refreshing={card.loading && card.data !== undefined}
      footer={showOffline ? <PlainButton label={t('m.card.trySync')} icon="sync-outline" color={colors.text} onPress={card.reload} /> : undefined}>
      {showOffline && offline ? (
        <OfflineCard preview={offline} />
      ) : card.error ? (
        <>
          <Notice tone="error">{errorMessage(t, card.error)}</Notice>
          <PlainButton label={t('m.common.retry')} onPress={card.reload} />
        </>
      ) : (
        <QueryView query={card}>{(data) => (data.available ? <AvailableCard card={data} syncedAt={syncedAt} /> : <Unavailable card={data} />)}</QueryView>
      )}
    </StepScreen>
  );
}

/** C01's 55 × 52 shortcut tile with its 13 px bold label. */
function Shortcut({ icon, label, background, color, onPress }: { icon: IconName; label: string; background: string; color: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
      <View style={[styles.shortcutTile, { backgroundColor: background }]} accessible={false}>
        <Ionicons name={icon} size={px(24)} color={color} />
      </View>
      <Label size={13} weight={700} color={identityColors.black} align="center">
        {label}
      </Label>
    </Pressable>
  );
}

/**
 * C01: the card as the owner designed it (17 November 2026), with the member's own photo and drawn
 * signature and the live QR, then Figma's red "Show secure code" and the shortcut tiles. The QR is
 * fetched only while this tab is on screen.
 */
function AvailableCard({ card, syncedAt }: { card: MemberCard; syncedAt: string | null }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [width, setWidth] = useState(0);
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const qrCode = useLiveCardCode(focused);
  const renewalOpen = useRenewalOpen();

  return (
    <>
      <View onLayout={(event) => setWidth(Math.min(event.nativeEvent.layout.width, CARD_WIDTH))} style={styles.cardSlot}>
        {width > 0 ? (
          <MemberIdCard
            card={card}
            width={width}
            qrCode={qrCode}
            onPhotoPress={() => router.push('/card/photo' as Href)}
            onSignPress={() => router.push('/card/sign' as Href)}
          />
        ) : null}
      </View>

      <Pressable onPress={() => router.push('/card/code')} accessibilityRole="button" style={({ pressed }) => [styles.codeButton, pressed && styles.pressed]}>
        <Ionicons name="qr-code-outline" size={px(22)} color={colors.onPrimary} accessible={false} />
        <Label size={18} weight={700} color={colors.onPrimary}>
          {t('m.card.showCode')}
        </Label>
      </Pressable>

      <View style={styles.shortcuts}>
        <Shortcut icon="qr-code-outline" label={t('m.card.wallet')} background={colors.primary} color={colors.onPrimary} onPress={() => router.push('/card/share' as Href)} />
        <Shortcut icon="ribbon-outline" label={t('m.card.progress')} background={homeColors.shortcutGreen} color={homeColors.shortcutGreenIcon} onPress={() => router.push('/card/progress')} />
        {/* M33, M34: entered from the card tab (BRD screen catalogue). */}
        {renewalOpen ? (
          <Shortcut icon="document-text-outline" label={t('m.card.certificates')} background={homeColors.shortcutBlue} color={homeColors.shortcutBlueIcon} onPress={() => router.push('/renewal/certificates' as Href)} />
        ) : null}
      </View>

      {syncedAt ? (
        <Label size={13} color={colors.textMuted} align="center">
          {t('m.card.syncedAt', { time: formatTime(syncedAt, language) })}
        </Label>
      ) : null}
    </>
  );
}

/** C06's detail rows: grey label on the left, bold value on the right. */
function DetailLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailLine}>
      <Label size={15} color={colors.textMuted}>
        {label}
      </Label>
      <Label size={15} weight={700} align="right" style={styles.flex}>
        {value}
      </Label>
    </View>
  );
}

/** C06 Card not available: the lock badge, why, and where to go next. */
function Unavailable({ card }: { card: MemberCard }) {
  const { t } = useTranslation();
  const renewalOpen = useRenewalOpen();
  const reason = !card.identityVerified ? 'notActiveBody' : `unavailable_membership_${card.membershipState}`;
  const restricted = card.membershipState === 'suspended';
  const pill = !card.identityVerified || card.membershipState === 'pending'
    ? { tone: 'amber' as const, label: t('m.card.pending') }
    : restricted
      ? { tone: 'red' as const, label: t('m.card.restricted') }
      : { tone: 'grey' as const, label: t(`m.home.membership_${card.membershipState}`) };
  const reasonLine = !card.identityVerified
    ? t('m.card.stepIdentity')
    : card.membershipState === 'pending'
      ? t('m.card.membershipAwaiting')
      : t(`m.home.membership_${card.membershipState}`);

  return (
    <View style={styles.unavailable}>
      <View style={styles.lock} accessible={false}>
        <Ionicons name="lock-closed-outline" size={px(28)} color={colors.textMuted} />
      </View>
      <Label size={30} weight={700} align="center" header>
        {t('m.card.notAvailable')}
      </Label>
      <Label size={15} color={colors.textMuted} align="center">
        {t(`m.card.${reason}`, { defaultValue: t('m.errors.card_not_available') })}
      </Label>
      <Pill tone={pill.tone} label={pill.label} />
      <Card style={styles.details}>
        <DetailLine label={t('m.card.reason')} value={reasonLine} />
        {card.memberCode ? (
          <>
            <Divider />
            <DetailLine label={t('m.card.reference')} value={card.memberCode} />
          </>
        ) : null}
      </Card>
      <Label size={15} color={colors.textMuted} align="center">
        {t('m.card.stillCan')}
      </Label>
      <View style={styles.unavailableButtons}>
        <Pressable onPress={() => router.push('/support/request' as Href)} accessibilityRole="button" style={({ pressed }) => [styles.codeButton, pressed && styles.pressed]}>
          <Ionicons name="chatbox-ellipses-outline" size={px(22)} color={colors.onPrimary} accessible={false} />
          <Label size={18} weight={700} color={colors.onPrimary}>
            {t('m.card.contactSupport')}
          </Label>
        </Pressable>
        {renewalOpen && card.membershipState === 'inactive' ? (
          // OD-43: a membership that lapsed at renewal is made Active again by confirming the details.
          <PlainButton label={t('m.renewal.renewNow')} color={colors.text} onPress={() => router.push('/renewal' as Href)} />
        ) : (
          <PlainButton label={t('m.card.viewStatus')} color={colors.text} onPress={() => router.push('/verify')} />
        )}
      </View>
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  cardSlot: { width: '100%', alignItems: 'center' },
  codeButton: { height: 50, borderRadius: 12, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  shortcuts: { flexDirection: 'row', justifyContent: 'space-around' },
  shortcut: { width: 90, alignItems: 'center', gap: 10 },
  shortcutTile: { width: 55, height: 52, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  offlinePill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 24, paddingHorizontal: 12, borderRadius: 12, backgroundColor: identityColors.amberPanel, alignSelf: 'center' },
  unavailable: { gap: 17, paddingTop: 40 },
  // C06's 90 px lock badge: the page colour in a gold ring with a soft gold glow.
  lock: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: identityColors.cameraGuide,
    backgroundColor: identityColors.tagGrey,
    shadowColor: identityColors.cameraGuide,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  details: { paddingHorizontal: 10, paddingVertical: 14, gap: 13 },
  detailLine: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  unavailableButtons: { gap: 16, marginTop: 30 },
});
