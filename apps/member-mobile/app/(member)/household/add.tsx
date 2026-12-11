import type { HouseholdMember } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { useApiAction, useApiQuery } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import {
  CHILD_RELATIONSHIPS,
  type ChildRelationship,
  validChildBirthYear,
  validFirstName,
} from '@/features/household/labels';
import { Label, Panel, RedButton, TickRow } from '@/features/identity/parts';
import { FigmaField, FigmaSelect, Segmented } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

type Kind = 'child' | 'adult';

/**
 * Screen M07: add or correct a child (MP-FEA-002 §4.1, OD-31 recommendation).
 * A guardian-managed minimum record: first name, relationship and birth year only. Never an ID
 * number, phone or photo, and no account. The verified adult who adds it is its guardian, and says so.
 * Adults are never added here: choosing Adult opens the invitation (M08), and they join only by
 * accepting it (M09). Figma's "Lives here" choice is not shown: the record has no such field.
 */
export default function AddPersonScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const householdQuery = useApiQuery(() => api().getMyHousehold());
  if (!id) return <ChildForm child={null} />;
  return (
    <QueryView query={householdQuery}>
      {(household) => {
        const child = household?.members.find((member) => member.id === id && member.role === 'dependent');
        return child ? <ChildForm child={child} /> : <Panel tone="amber">{t('m.errors.member_record_not_found')}</Panel>;
      }}
    </QueryView>
  );
}

function ChildForm({ child }: { child: HouseholdMember | null }) {
  const { t } = useTranslation();
  const [firstName, setFirstName] = useState(child?.displayName ?? '');
  const [relationship, setRelationship] = useState<ChildRelationship>(
    (CHILD_RELATIONSHIPS as readonly string[]).includes(child?.relationship ?? '') ? (child?.relationship as ChildRelationship) : 'child',
  );
  const [birthYear, setBirthYear] = useState(child?.birthYear ? String(child.birthYear) : '');
  const [guardian, setGuardian] = useState(Boolean(child));
  const [touched, setTouched] = useState(false);
  const nameOk = validFirstName(firstName);
  const yearOk = validChildBirthYear(birthYear);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/household'));

  const save = useApiAction(async () => {
    const body = { firstName: firstName.trim(), relationship, birthYear: Number(birthYear.trim()) };
    if (child) await api().updateHouseholdDependant(child.id, body);
    else await api().addHouseholdDependant(body);
    router.replace('/household');
  });
  const submit = () => {
    setTouched(true);
    if (nameOk && yearOk && guardian) void save.run();
  };
  const choose = (kind: Kind) => {
    if (kind === 'adult') router.replace('/household/invite');
  };

  return (
    <StepScreen
      title={child ? t('m.household.editChild') : t('m.household.addPerson')}
      steps={0}
      current={0}
      panelTop={60}
      gap={14}
      onBack={back}
      footer={
        <RedButton
          label={child ? t('m.household.saveChild') : t('m.household.addToHousehold')}
          busy={save.busy}
          busyLabel={t('m.common.saving')}
          disabled={!guardian}
          onPress={submit}
        />
      }>
      {child ? null : (
        <Segmented<Kind>
          label={t('m.household.addPerson')}
          selected="child"
          onSelect={choose}
          options={[
            { key: 'child', label: t('m.household.kindChild') },
            { key: 'adult', label: t('m.household.kindAdult') },
          ]}
        />
      )}
      <FigmaField
        label={t('m.household.firstName')}
        value={firstName}
        onChangeText={setFirstName}
        placeholder={t('m.household.firstNameHint')}
        maxLength={50}
        autoCapitalize="words"
        error={touched && !nameOk ? t('m.household.firstNameInvalid') : null}
      />
      <FigmaSelect<ChildRelationship>
        label={t('m.household.relationship')}
        selected={relationship}
        onSelect={setRelationship}
        options={CHILD_RELATIONSHIPS.map((key) => ({ key, label: t(`m.household.childRelationships.${key}`) }))}
      />
      <FigmaField
        label={t('m.household.birthYear')}
        value={birthYear}
        onChangeText={(value) => setBirthYear(value.replace(/[^0-9]/g, '').slice(0, 4))}
        placeholder={String(new Date().getFullYear() - 8)}
        keyboardType="number-pad"
        maxLength={4}
        error={touched && !yearOk ? t('m.household.birthYearInvalid') : null}
      />
      <TickRow checked={guardian} onChange={setGuardian} label={t('m.household.guardianConfirm')} />
      {save.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, save.error)}
        </Label>
      ) : null}
      <Panel tone="info">{t('m.household.adultInvites')}</Panel>
      <Panel tone="grey" icon="lock-closed-outline">
        {t('m.household.childIntro')}
      </Panel>
    </StepScreen>
  );
}
