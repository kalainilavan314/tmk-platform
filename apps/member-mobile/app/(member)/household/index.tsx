import type { Household, HouseholdMember } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { confirmAction, figmaStyles, monoFontFamily, useApiAction, useApiQuery, useLocalized } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { adultsOf, canManageChild, childrenOf, relationshipLabel } from '@/features/household/labels';
import { MemberRow } from '@/features/household/MemberRow';
import { Card, Divider, Label, Panel, Pill, PlainButton, RedButton } from '@/features/identity/parts';
import { FigmaField, FigmaSelect, SettingsCard } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type AdultRel = 'spouse' | 'parent' | 'sibling' | 'other';
const ADULT_RELATIONSHIPS: readonly AdultRel[] = ['spouse', 'parent', 'sibling', 'other'];

/**
 * Screen M06: My Household / எனது குடும்பம் (MP-FEA-002 §4.1).
 * One household per verified member: its name, area and size, then one list of its adults (each confirmed
 * their own entry), invitations still waiting, and children (guardian-managed minimum records, OD-31).
 * Strictly voluntary (BR-098); leaving is on the household privacy screen (M10).
 */
export default function HouseholdScreen() {
  const { t } = useTranslation();
  const householdQuery = useApiQuery(() => api().getMyHousehold());
  const invitationsQuery = useApiQuery(() => api().getMyInvitations());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const reload = () => {
    void householdQuery.reload();
    void invitationsQuery.reload();
  };
  const household = householdQuery.data;
  const invitations = (invitationsQuery.data?.received.length ?? 0) + (invitationsQuery.data?.sent.length ?? 0);

  return (
    <StepScreen
      title={t('m.household.title')}
      steps={0}
      current={0}
      panelTop={57}
      gap={20}
      onBack={back}
      onRefresh={reload}
      refreshing={(householdQuery.loading && household !== undefined) || (invitationsQuery.loading && invitationsQuery.data !== undefined)}
      footer={
        household ? (
          <RedButton label={t('m.household.addHouseholdMember')} icon="person-add-outline" onPress={() => router.push('/household/add')} />
        ) : undefined
      }>
      <QueryView query={householdQuery}>
        {(data) =>
          data ? (
            <ActiveHousehold household={data} onReload={reload} />
          ) : (
            <NoHousehold onCreated={reload} />
          )
        }
      </QueryView>
      <SettingsCard
        rows={[
          { title: t('m.household.privacyConsent'), icon: 'shield-checkmark-outline', onPress: () => router.push('/household/privacy') },
          ...(invitations > 0
            ? [{ title: `${t('m.household.pendingInvitations')} (${invitations})`, icon: 'mail-outline' as const, onPress: () => router.push('/household/invitations') }]
            : []),
        ]}
      />
    </StepScreen>
  );
}

/** The voluntary notice and a household name, with Create; invitations received are linked below. */
function NoHousehold({ onCreated }: { onCreated: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const create = useApiAction(async () => {
    await api().createHousehold({ name: name.trim() || null });
    onCreated();
  });
  return (
    <>
      <Panel tone="info">{`${t('m.household.voluntaryNotice')} ${t('m.household.voluntaryNoticeDetail')}`}</Panel>
      <Card style={styles.createCard}>
        <Label size={18} weight={700} header>
          {t('m.household.createTitle')}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {t('m.household.createDescription')}
        </Label>
        <FigmaField
          label={t('m.household.householdName')}
          value={name}
          onChangeText={setName}
          placeholder={t('m.household.householdNamePlaceholder')}
          maxLength={100}
        />
        {create.error ? (
          <Label size={13} weight={500} color={colors.error}>
            {errorMessage(t, create.error)}
          </Label>
        ) : null}
        <RedButton label={t('m.household.createButton')} busy={create.busy} onPress={() => void create.run()} />
      </Card>
    </>
  );
}

function ActiveHousehold({ household, onReload }: { household: Household; onReload: () => void }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [editing, setEditing] = useState<string | null>(null);
  const adults = adultsOf(household);
  const children = childrenOf(household);
  const me = adults.find((member) => member.memberId === household.myMemberId);
  const others = adults.filter((member) => member !== me);
  const place = household.places.find((item) => item.level === 'gn') ?? household.places[household.places.length - 1];
  const area = place ? localized(place.nameEn ?? place.code, place.nameTa ?? '') : t('m.household.areaNotSet');
  const adultLine = (member: HouseholdMember) => `${t('m.household.adultBadge')} · ${relationshipLabel(t, member)}`;

  return (
    <>
      <View style={styles.head}>
        <View style={styles.flex}>
          <Label size={15} weight={700} color={identityColors.sectionLabel} header>
            {household.name || t('m.household.title')}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {`${area} · ${t('m.household.peopleCount', { count: household.members.length })}`}
          </Label>
          <Label size={12} color={colors.textMuted} style={styles.code}>
            {household.householdCode}
          </Label>
        </View>
        {household.isHead ? <Pill tone="green" label={t('m.household.youManage')} /> : null}
      </View>

      <Card style={styles.members}>
        {me ? (
          <MemberRow
            name={t('m.household.nameYou', { name: me.displayName })}
            detail={me.role === 'head' ? `${t('m.household.adultBadge')} · ${t('m.household.headBadge')}` : adultLine(me)}
            right={<Pill tone="green" tick label={t('m.household.confirmed')} />}
          />
        ) : null}
        {others.map((member) => (
          <Fragment key={member.id}>
            <Divider />
            <MemberRow
              name={member.displayName}
              detail={adultLine(member)}
              right={<Pill tone="green" label={t('m.household.confirmed')} />}
              onPress={household.isHead ? () => setEditing(editing === member.id ? null : member.id) : undefined}
              accessibilityHint={t('m.household.manageAdultHint')}
            />
            {editing === member.id ? <AdultEditor member={member} onDone={() => { setEditing(null); onReload(); }} /> : null}
          </Fragment>
        ))}
        {household.isHead
          ? household.pendingInvitations.map((invitation) => (
              <Fragment key={invitation.id}>
                <Divider />
                <MemberRow
                  name={invitation.inviteeCode ?? t('m.household.invitedAdult')}
                  detail={`${t('m.household.adultBadge')} · ${t(`m.household.relationships.${invitation.relationship}`, invitation.relationship)}`}
                  right={<Pill tone="amber" label={t('m.household.invited')} />}
                  onPress={() => router.push('/household/invitations')}
                />
              </Fragment>
            ))
          : null}
        {children.map((child) => (
          <Fragment key={child.id}>
            <Divider />
            <MemberRow
              name={child.displayName}
              detail={[
                relationshipLabel(t, child),
                child.birthYear ? t('m.household.bornIn', { year: child.birthYear }) : null,
                child.guardianMemberId === household.myMemberId ? t('m.household.addedByYou') : null,
              ]
                .filter(Boolean)
                .join(' · ')}
              onPress={canManageChild(household, child) ? () => router.push({ pathname: '/household/add', params: { id: child.id } }) : undefined}
            />
          </Fragment>
        ))}
      </Card>
      <Panel tone="info" icon="shield-checkmark-outline">
        {t('m.household.adultsControl')}
      </Panel>
      {household.isHead ? (
        <PlainButton label={t('m.household.inviteAnAdult')} icon="send-outline" color={colors.text} onPress={() => router.push('/household/invite')} />
      ) : null}
    </>
  );
}

/** The head corrects an adult's relationship or removes them (each adult still controls their own data). */
function AdultEditor({ member, onDone }: { member: HouseholdMember; onDone: () => void }) {
  const { t } = useTranslation();
  const [relationship, setRelationship] = useState<AdultRel>(
    (ADULT_RELATIONSHIPS as readonly string[]).includes(member.relationship) ? (member.relationship as AdultRel) : 'other',
  );
  const correct = useApiAction(async () => {
    await api().correctHouseholdRelationship(member.id, { relationship });
    onDone();
  });
  const remove = useApiAction(async () => {
    await api().removeHouseholdMember(member.id);
    onDone();
  });
  const confirmRemove = async () => {
    const confirmed = await confirmAction({
      title: t('m.household.removeMember'),
      message: t('m.household.removeConfirm', { name: member.displayName }),
      confirmLabel: t('m.household.removeMember'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (confirmed) void remove.run();
  };
  const failed = correct.error ?? remove.error;
  return (
    <View style={styles.editor}>
      <FigmaSelect<AdultRel>
        label={t('m.household.relationship')}
        selected={relationship}
        onSelect={setRelationship}
        options={ADULT_RELATIONSHIPS.map((key) => ({ key, label: t(`m.household.relationships.${key}`) }))}
      />
      {failed ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, failed)}
        </Label>
      ) : null}
      <RedButton
        label={t('m.household.saveRelationship')}
        busy={correct.busy}
        busyLabel={t('m.common.saving')}
        disabled={relationship === member.relationship}
        onPress={() => void correct.run()}
      />
      <PlainButton label={t('m.household.removeMember')} color={colors.primary} onPress={() => void confirmRemove()} />
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1, gap: 4 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 89,
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.receiptEdge,
    backgroundColor: colors.warningBackground,
  },
  code: { fontFamily: monoFontFamily },
  members: { borderWidth: 0, paddingHorizontal: 10, paddingVertical: 4 },
  editor: { gap: 10, paddingBottom: 12 },
  createCard: { gap: 12, paddingHorizontal: 14, paddingVertical: 16 },
});
