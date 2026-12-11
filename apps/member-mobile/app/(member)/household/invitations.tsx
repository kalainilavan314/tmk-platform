import Ionicons from '@expo/vector-icons/Ionicons';
import type { HouseholdInvitation } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { confirmAction, figmaStyles, formatDate, px, useApiAction, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, PlainButton, RedButton, TickRow } from '@/features/identity/parts';
import { SectionTitle } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/**
 * Screen M09: Household invitation response
 * BRD v1.1 SC-22, FR-HH-006, BR-099; MP-FEA-002 §4.1.
 * The adult accepts or declines; they join, with the relationship, only after accepting, and accepting
 * shares their name and relationship with the household's adults, which they tick first. Accepting
 * needs a verified identity (M06). The head sees and can withdraw what they sent.
 */
export default function HouseholdInvitationsScreen() {
  const { t } = useTranslation();
  const invitationsQuery = useApiQuery(() => api().getMyInvitations());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/household'));
  const respond = useApiAction(async (invitationId: string, action: 'accept' | 'decline') => {
    await api().respondInvitation(invitationId, { action });
    if (action === 'accept') router.replace('/household');
    else void invitationsQuery.reload();
  });
  const revoke = useApiAction(async (invitationId: string) => {
    await api().revokeInvitation(invitationId);
    void invitationsQuery.reload();
  });
  const confirmRevoke = async (invitationId: string) => {
    const ok = await confirmAction({
      title: t('m.household.revoke'),
      message: t('m.household.revokeConfirm'),
      confirmLabel: t('m.household.revoke'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (ok) void revoke.run(invitationId);
  };

  return (
    <StepScreen
      title={t('m.household.pendingInvitations')}
      steps={0}
      current={0}
      panelTop={30}
      gap={18}
      onBack={back}
      onRefresh={invitationsQuery.reload}
      refreshing={invitationsQuery.loading && invitationsQuery.data !== undefined}>
      <QueryView query={invitationsQuery}>
        {(data) => (
          <>
            {data.received.length === 0 && data.sent.length === 0 ? (
              <Label size={15} color={colors.textMuted}>
                {t('m.household.noInvitations')}
              </Label>
            ) : null}
            {data.received.map((invitation) => (
              <Received
                key={invitation.id}
                invitation={invitation}
                busy={respond.busy}
                onAnswer={(action) => void respond.run(invitation.id, action)}
              />
            ))}
            {respond.error ? (
              <Label size={13} weight={500} color={colors.error}>
                {errorMessage(t, respond.error)}
              </Label>
            ) : null}
            {data.sent.length > 0 ? (
              <>
                <SectionTitle>{t('m.household.sentInvitations')}</SectionTitle>
                <Card style={styles.sent}>
                  {data.sent.map((invitation, index) => (
                    <Fragment key={invitation.id}>
                      {index > 0 ? <Divider /> : null}
                      <Sent invitation={invitation} busy={revoke.busy} onRevoke={() => void confirmRevoke(invitation.id)} />
                    </Fragment>
                  ))}
                </Card>
                {revoke.error ? (
                  <Label size={13} weight={500} color={colors.error}>
                    {errorMessage(t, revoke.error)}
                  </Label>
                ) : null}
              </>
            ) : null}
          </>
        )}
      </QueryView>
    </StepScreen>
  );
}

/** M09's invitation: the gold people mark, "Join a household?", who invited you as what, and the answer. */
function Received({ invitation, busy, onAnswer }: { invitation: HouseholdInvitation; busy: boolean; onAnswer: (action: 'accept' | 'decline') => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [share, setShare] = useState(false);
  const relationship = t(`m.household.relationships.${invitation.relationship}`, invitation.relationship);
  return (
    <View style={styles.received}>
      <View style={styles.mark} accessible={false}>
        <Ionicons name="people-outline" size={px(40)} color={identityColors.amberText} />
      </View>
      <Label size={26} weight={700} align="center" header>
        {t('m.household.joinQuestion')}
      </Label>
      <Label size={15} color={colors.textMuted} align="center">
        {t('m.household.invitedYouAs', { name: invitation.inviterName, relationship })}
      </Label>
      <Card style={styles.facts}>
        <Fact label={t('m.household.householdLabel')} value={invitation.householdName || t('m.household.title')} />
        <Divider />
        <Fact label={t('m.household.invitationEnds')} value={formatDate(invitation.expiresAt, language)} />
      </Card>
      <TickRow checked={share} onChange={setShare} label={t('m.household.shareNameConsent')} />
      <Label size={13} color={colors.textMuted} align="center">
        {t('m.household.leaveAnyTime')}
      </Label>
      <RedButton label={t('m.household.accept')} busy={busy} disabled={!share} onPress={() => onAnswer('accept')} />
      <PlainButton label={t('m.household.decline')} color={colors.text} onPress={() => onAnswer('decline')} />
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Label size={15} color={colors.textMuted} style={styles.flex}>
        {label}
      </Label>
      <Label size={13} weight={700} color={identityColors.black}>
        {value}
      </Label>
    </View>
  );
}

/** An invitation the head sent: the member code typed (never the invitee's name before they accept). */
function Sent({ invitation, busy, onRevoke }: { invitation: HouseholdInvitation; busy: boolean; onRevoke: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  return (
    <View style={styles.sentRow}>
      <View style={styles.flex}>
        <Label size={15} weight={700}>
          {invitation.inviteeCode ?? t('m.household.invitedAdult')}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {`${t(`m.household.relationships.${invitation.relationship}`, invitation.relationship)} · ${t('m.household.endsOn', { date: formatDate(invitation.expiresAt, language) })}`}
        </Label>
      </View>
      <Pressable
        onPress={onRevoke}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={`${t('m.household.revoke')}: ${invitation.inviteeCode ?? ''}`}
        style={({ pressed }) => [styles.revoke, (pressed || busy) && styles.pressed]}>
        <Label size={13} weight={700} color={colors.primary}>
          {t('m.household.revoke')}
        </Label>
      </Pressable>
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  received: { gap: 14 },
  mark: {
    width: 89,
    height: 89,
    borderRadius: 45,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: identityColors.cameraGuide,
    backgroundColor: identityColors.amberPanel,
    shadowColor: identityColors.cameraGuide,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
    marginBottom: 6,
  },
  facts: { paddingHorizontal: 10, paddingVertical: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', minHeight: 50, gap: 10 },
  sent: { paddingHorizontal: 10, paddingVertical: 4 },
  sentRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60 },
  revoke: { minHeight: 39, paddingHorizontal: 12, borderRadius: 15, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
});
