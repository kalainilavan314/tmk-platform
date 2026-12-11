import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px, useApiAction, useApiQuery } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { Card, Label, Panel, PlainButton, RedButton } from '@/features/identity/parts';
import { FigmaField, FigmaSelect } from '@/features/profile/parts';
import { API_URL, api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type AdultRel = 'spouse' | 'parent' | 'sibling' | 'other';
const ADULT_RELATIONSHIPS: readonly AdultRel[] = ['spouse', 'parent', 'sibling', 'other'];

/**
 * Screen M08: invite an adult (MP-FEA-002 §4.1; BRD FR-HH-004, BR-099).
 * By their member code, or through the share sheet with a short message in Tamil and English that
 * names only the household. The answer never shows the invitee's name: they join, and are named,
 * only after they accept (M09). Figma's name and mobile-number fields are not used: an invitation
 * goes to a member, found by their member code, not to a phone number.
 */
export default function InviteAdultScreen() {
  const { t, i18n } = useTranslation();
  const householdQuery = useApiQuery(() => api().getMyHousehold());
  const householdName = householdQuery.data?.name ?? null;
  const [memberCode, setMemberCode] = useState('');
  const [relationship, setRelationship] = useState<AdultRel>('spouse');
  const [sent, setSent] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/household'));

  const invite = useApiAction(async () => {
    setSent(false);
    await api().inviteAdult({ memberCode: memberCode.trim().toUpperCase(), relationship });
    setSent(true);
    setMemberCode('');
  });
  const messageIn = (language: 'ta' | 'en') => {
    const fixed = i18n.getFixedT(language);
    return householdName ? fixed('m.household.shareMessage', { household: householdName }) : fixed('m.household.shareMessageUnnamed');
  };
  const share = async () => {
    const message = [messageIn('ta'), messageIn('en'), ...(API_URL ? [API_URL] : [])].join('\n\n');
    try {
      await Share.share({ message });
    } catch {
      // Closed or not available on this device: nothing was shared.
    }
  };

  return (
    <StepScreen
      title={t('m.household.inviteAnAdult')}
      steps={0}
      current={0}
      panelTop={45}
      gap={16}
      onBack={back}
      footer={
        sent ? (
          <RedButton label={t('m.common.done')} onPress={() => router.replace('/household')} />
        ) : (
          <RedButton
            label={t('m.household.sendInvite')}
            icon="send-outline"
            busy={invite.busy}
            busyLabel={t('m.common.saving')}
            disabled={memberCode.trim().length < 3}
            onPress={() => void invite.run()}
          />
        )
      }>
      <FigmaField
        label={t('m.household.memberCode')}
        value={memberCode}
        onChangeText={(value) => {
          setSent(false);
          setMemberCode(value.toUpperCase());
        }}
        placeholder={t('m.household.memberCodePlaceholder')}
        autoCapitalize="characters"
      />
      <FigmaSelect<AdultRel>
        label={t('m.household.relationship')}
        selected={relationship}
        onSelect={setRelationship}
        options={ADULT_RELATIONSHIPS.map((key) => ({ key, label: t(`m.household.relationships.${key}`) }))}
      />
      <Label size={13} color={colors.textMuted}>
        {t('m.household.inviteAdultDescription')}
      </Label>
      {invite.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, invite.error)}
        </Label>
      ) : null}
      {sent ? <Panel tone="info" icon="checkmark-circle-outline">{t('m.household.inviteSuccess')}</Panel> : null}

      <View style={styles.preview}>
        <Label size={15} weight={700} color={identityColors.amberText}>
          {t('m.household.messagePreview')}
        </Label>
        <Label size={13} color={identityColors.black}>
          {messageIn(i18n.language === 'ta' ? 'ta' : 'en')}
        </Label>
      </View>

      <Card style={styles.sees}>
        <Label size={15} weight={700} color={identityColors.black}>
          {t('m.household.afterAccepting')}
        </Label>
        <SeeRow shown label={t('m.household.seeNames')} />
        <SeeRow shown={false} label={t('m.household.seeNever')} detail={t('m.household.neverShared')} />
      </Card>
      <PlainButton label={t('m.household.shareTitle')} icon="share-outline" color={colors.text} onPress={() => void share()} />
    </StepScreen>
  );
}

/** A green tick or grey cross tile with what an adult who joins can or cannot see. */
function SeeRow({ shown, label, detail }: { shown: boolean; label: string; detail?: string }) {
  return (
    <View style={styles.seeRow}>
      <View style={[styles.seeTile, { backgroundColor: shown ? colors.successBackground : colors.surfaceVariant }]} accessible={false}>
        <Ionicons name={shown ? 'checkmark' : 'close'} size={px(22)} color={shown ? colors.successText : colors.textMuted} />
      </View>
      <View style={styles.flex}>
        <Label size={15} weight={700} color={identityColors.black}>
          {label}
        </Label>
        {detail ? (
          <Label size={13} color={colors.textMuted}>
            {detail}
          </Label>
        ) : null}
      </View>
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  preview: {
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: identityColors.receiptEdge,
    backgroundColor: colors.warningBackground,
  },
  sees: { gap: 12, paddingHorizontal: 10, paddingVertical: 16 },
  seeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  seeTile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
