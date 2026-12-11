import type { BloodContactMethod, BloodDonorHome, BloodGroup } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiAction, useApiQuery, useMember } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FilterChip } from '@/components/FilterChip';
import { StepScreen } from '@/components/StepScreen';
import { BroadAreaFields, type BroadArea } from '@/features/bloodDonors/BroadAreaFields';
import { DropMark } from '@/features/bloodDonors/DropMark';
import {
  AVAILABILITY,
  availabilityOf,
  availabilityValues,
  CONTACT_METHODS,
  DONOR_LIMITS,
  type Availability,
} from '@/features/bloodDonors/labels';
import { Label, Panel, RedButton, TickRow } from '@/features/identity/parts';
import { FigmaField } from '@/features/profile/parts';
import { PHONE } from '@/features/support/labels';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** M37: opt in as a blood donor, or change the details. Consent is given again every time (FR-BLD-001). */
export default function DonorEnrolScreen() {
  const { t } = useTranslation();
  const home = useApiQuery(() => api().getMyBloodDonor());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/blood-donors'));
  if (home.data) return <DonorForm data={home.data} onBack={back} />;
  return (
    <StepScreen title={t('m.bloodDonors.enrolTitle')} steps={0} current={0} panelTop={42} onBack={back}>
      <FeatureQueryView feature="bloodDonors" query={home}>
        {() => null}
      </FeatureQueryView>
    </StepScreen>
  );
}

/** The saved broad area, or the member's own district for a first enrolment. */
function areaFrom(donor: BloodDonorHome['donor'], memberDistrict: string | null): BroadArea {
  if (!donor) return { district: memberDistrict, ds: null };
  const district = donor.districtKey.startsWith('district:') ? donor.districtKey.slice('district:'.length) : memberDistrict;
  return { district, ds: donor.areaKey.startsWith('ds:') ? donor.areaKey.slice('ds:'.length) : null };
}

function DonorForm({ data, onBack }: { data: BloodDonorHome; onBack: () => void }) {
  const { t } = useTranslation();
  const member = useMember();
  const donor = data.donor;
  const [group, setGroup] = useState<BloodGroup | null>(donor?.bloodGroup ?? null);
  const [area, setArea] = useState<BroadArea>(() => areaFrom(donor, member.districtCode));
  const [name, setName] = useState(donor?.contactName ?? member.fullName);
  const [phone, setPhone] = useState(donor?.contactPhone ?? member.phone ?? '');
  const [methods, setMethods] = useState<BloodContactMethod[]>(donor?.contactMethods ?? ['call']);
  const [availability, setAvailability] = useState<Availability>(
    donor ? availabilityOf(donor.available, donor.pausedUntil) : 'now',
  );
  const [availabilityChanged, setAvailabilityChanged] = useState(false);
  const [consent, setConsent] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const problems = {
    group: !group,
    area: !area.district,
    name: name.trim().length < DONOR_LIMITS.nameMin,
    phone: !PHONE.test(phone.trim()),
    methods: methods.length === 0,
    consent: !consent,
  };
  const save = useApiAction(async () => {
    if (!group || !area.district) return;
    // An unchanged pause keeps its date instead of starting again from today.
    const keep = donor && !availabilityChanged;
    const values = keep ? { available: donor.available, pausedUntil: donor.pausedUntil } : availabilityValues(availability);
    await api().saveMyBloodDonor({
      bloodGroup: group,
      area: area.ds ? { level: 'ds', code: area.ds } : { level: 'district', code: area.district },
      contactName: name.trim(),
      contactPhone: phone.trim(),
      contactMethods: methods,
      ...values,
      consent,
    });
    onBack();
  });
  const submit = () => {
    if (Object.values(problems).some(Boolean)) {
      setShowErrors(true);
      return;
    }
    void save.run();
  };
  const toggle = (method: BloodContactMethod, on: boolean) =>
    setMethods((current) => (on ? [...current, method] : current.filter((item) => item !== method)));
  const error = (problem: boolean, message: string) => (showErrors && problem ? message : null);

  return (
    <StepScreen
      title={t('m.bloodDonors.enrolTitle')}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={onBack}
      footer={
        <RedButton
          label={donor ? t('m.bloodDonors.saveChanges') : t('m.bloodDonors.join')}
          busy={save.busy}
          busyLabel={t('m.common.saving')}
          onPress={submit}
        />
      }>
      <DropMark />

      <Label size={15} weight={700} header>
        {t('m.bloodDonors.bloodGroup')}
      </Label>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.bloodDonors.bloodGroup')}>
        {data.bloodGroups.map((value) => (
          <FilterChip key={value} label={value} selected={group === value} onPress={() => setGroup(value)} />
        ))}
      </View>
      <ErrorLine message={error(problems.group, t('m.bloodDonors.groupError'))} />
      <Label size={13} color={colors.textMuted}>
        {t('m.bloodDonors.selfDeclared')}
      </Label>

      <Label size={15} weight={700} header>
        {t('m.bloodDonors.areaHeading')}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {t('m.bloodDonors.areaHint')}
      </Label>
      <BroadAreaFields value={area} onChange={setArea} error={error(problems.area, t('m.bloodDonors.areaError'))} />

      <Label size={15} weight={700} header>
        {t('m.bloodDonors.contactHeading')}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {t('m.bloodDonors.contactHint')}
      </Label>
      <FigmaField
        label={t('m.bloodDonors.contactName')}
        value={name}
        maxLength={DONOR_LIMITS.nameMax}
        autoCapitalize="words"
        onChangeText={setName}
        error={error(problems.name, t('m.bloodDonors.nameError'))}
      />
      <FigmaField
        label={t('m.bloodDonors.contactPhone')}
        value={phone}
        keyboardType="phone-pad"
        maxLength={16}
        onChangeText={setPhone}
        error={error(problems.phone, t('m.bloodDonors.phoneError'))}
      />
      <Label size={15} weight={700} color={colors.textSecondary}>
        {t('m.bloodDonors.contactWays')}
      </Label>
      {CONTACT_METHODS.map((method) => (
        <TickRow key={method} label={t(`m.bloodDonors.method_${method}`)} checked={methods.includes(method)} onChange={(on) => toggle(method, on)} />
      ))}
      <ErrorLine message={error(problems.methods, t('m.bloodDonors.methodsError'))} />

      <Label size={15} weight={700} header>
        {t('m.bloodDonors.availabilityHeading')}
      </Label>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.bloodDonors.availabilityHeading')}>
        {AVAILABILITY.map((key) => (
          <FilterChip
            key={key}
            label={t(`m.bloodDonors.availability_${key}`)}
            selected={availability === key}
            onPress={() => {
              setAvailability(key);
              setAvailabilityChanged(true);
            }}
          />
        ))}
      </View>
      <Label size={13} color={colors.textMuted}>
        {t(`m.bloodDonors.availabilityHelp_${availability}`)}
      </Label>

      <TickRow checked={consent} onChange={setConsent} label={t('m.bloodDonors.consentLabel')} />
      <ErrorLine message={error(problems.consent, t('m.bloodDonors.consentError'))} />
      <Panel tone="info">{t('m.bloodDonors.medicalStatement')}</Panel>
      {save.error ? <Panel tone="amber">{errorMessage(t, save.error, 'bloodDonors')}</Panel> : null}
    </StepScreen>
  );
}

function ErrorLine({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Label size={13} weight={500} color={colors.error}>
      {message}
    </Label>
  );
}

const styles = figmaStyles({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
