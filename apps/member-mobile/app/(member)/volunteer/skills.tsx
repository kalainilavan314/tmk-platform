import Ionicons from '@expo/vector-icons/Ionicons';
import type { VolunteerAvailability, VolunteerSkills, VolunteerTravelArea } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, confirmAction, Notice, useApiAction, useApiQuery, useLocalized } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FieldError } from '@/components/FieldError';
import { StepScreen } from '@/components/StepScreen';
import { Label, TextAction, TickRow } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

// The limits the API enforces (VolunteerProfileIn).
const MAX_SKILLS = 10;

const TRAVEL: VolunteerTravelArea[] = ['my_gn', 'my_ds'];

/**
 * H10 Volunteer skills, as Figma draws it: skills from the server's list and the free times as red
 * and white buttons, how far the member travels in a drop-down box, and the consent tick; Save is
 * fixed at the bottom. Nothing is saved until the member ticks consent to share it with authorised
 * volunteer coordinators (FR-VOL-003); withdrawing consent deletes the profile. Figma's "Anything we
 * should know?" box is left out: the server has nowhere to keep it yet.
 */
export default function SkillsScreen() {
  const { t } = useTranslation();
  const skills = useApiQuery(() => api().getVolunteerSkills());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/volunteer'));
  if (skills.data) return <SkillsForm data={skills.data} reload={skills.reload} onBack={back} title={t('m.volunteer.skillsTitle')} />;
  // Loading, a failure or the feature switched off: the same frame, without the Save button.
  return (
    <StepScreen title={t('m.volunteer.skillsTitle')} steps={0} current={0} panelTop={41} onBack={back}>
      <FeatureQueryView feature="volunteer" query={skills}>
        {() => null}
      </FeatureQueryView>
    </StepScreen>
  );
}

function SkillsForm({ data, reload, onBack, title }: { data: VolunteerSkills; reload: () => void; onBack: () => void; title: string }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [skills, setSkills] = useState<string[]>(data.profile?.skills ?? []);
  const [availability, setAvailability] = useState<VolunteerAvailability[]>(data.profile?.availability ?? []);
  const [travelArea, setTravelArea] = useState<VolunteerTravelArea>(data.profile?.travelArea ?? 'my_gn');
  const [consent, setConsent] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [askConsent, setAskConsent] = useState(false);
  const [outcome, setOutcome] = useState<'saved' | 'withdrawn' | null>(null);

  const save = useApiAction(async () => {
    await api().saveVolunteerProfile({ skills, availability, travelArea, consent });
    setOutcome('saved');
    reload();
  });
  const withdraw = useApiAction(async () => {
    const confirmed = await confirmAction({
      title: t('m.volunteer.withdrawConsentTitle'),
      message: t('m.volunteer.withdrawConsentBody'),
      confirmLabel: t('m.volunteer.withdrawConsent'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (!confirmed) return;
    await api().withdrawVolunteerProfile();
    setSkills([]);
    setAvailability([]);
    setTravelArea('my_gn');
    setConsent(false);
    setShowErrors(false);
    setOutcome('withdrawn');
    reload();
  });

  const skillsMissing = skills.length === 0;
  const tooManySkills = skills.length > MAX_SKILLS;
  const availabilityMissing = availability.length === 0;
  const submit = () => {
    setOutcome(null);
    const incomplete = skillsMissing || tooManySkills || availabilityMissing;
    setShowErrors(incomplete);
    setAskConsent(!consent);
    if (incomplete || !consent) return;
    void save.run();
  };

  return (
    <StepScreen
      title={title}
      steps={0}
      current={0}
      panelTop={41}
      gap={24}
      onBack={onBack}
      footer={<Button label={t('m.volunteer.saveSkills')} busy={save.busy} disabled={withdraw.busy} onPress={submit} />}>
      <View style={styles.block}>
        <Label size={15} weight={700} color={colors.textSecondary} header>
          {t('m.volunteer.skillsHeading')}
        </Label>
        <MultiChips
          label={t('m.volunteer.skillsHeading')}
          selected={skills}
          onChange={setSkills}
          options={data.skills.map((skill) => ({ key: skill.key, label: localized(skill.nameEn, skill.nameTa) }))}
        />
        {showErrors && skillsMissing ? <FieldError text={t('m.volunteer.skillsError')} /> : null}
        {showErrors && tooManySkills ? <FieldError text={t('m.volunteer.tooManySkills', { max: MAX_SKILLS })} /> : null}
      </View>

      <View style={styles.block}>
        <Label size={15} weight={700} color={colors.textSecondary} header>
          {t('m.volunteer.availability')}
        </Label>
        <MultiChips
          label={t('m.volunteer.availability')}
          selected={availability}
          onChange={setAvailability}
          options={data.availability.map((key) => ({ key, label: t(`m.volunteer.availability_${key}`) }))}
        />
        {showErrors && availabilityMissing ? <FieldError text={t('m.volunteer.availabilityError')} /> : null}
      </View>

      <TravelChoice value={travelArea} onChange={setTravelArea} />

      <View style={styles.consent}>
        <TickRow
          checked={consent}
          onChange={(value) => {
            setConsent(value);
            if (value) setAskConsent(false);
          }}
          label={t('m.volunteer.consent')}
        />
        {askConsent ? <FieldError text={t('m.volunteer.saveNeedsConsent')} /> : null}
      </View>

      {outcome === 'saved' ? <Notice tone="success">{t('m.volunteer.skillsSaved')}</Notice> : null}
      {outcome === 'withdrawn' ? <Notice tone="success">{t('m.volunteer.consentWithdrawn')}</Notice> : null}
      {save.error ?? withdraw.error ? (
        <Notice tone="error">{errorMessage(t, save.error ?? withdraw.error, 'volunteer')}</Notice>
      ) : null}

      {data.profile ? (
        <TextAction label={t('m.volunteer.withdrawConsent')} align="center" onPress={() => void withdraw.run()} />
      ) : null}
    </StepScreen>
  );
}

/** Figma's skill and time buttons: red with a tick when chosen, white with a fine edge otherwise. */
function MultiChips<K extends string>({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: { key: K; label: string }[];
  selected: K[];
  /** Takes an update of the current choice, so two quick taps both count. */
  onChange: (update: (current: K[]) => K[]) => void;
}) {
  const toggle = (key: K) => onChange((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  return (
    <View style={styles.chips} accessibilityLabel={label}>
      {options.map((option) => {
        const chosen = selected.includes(option.key);
        return (
          <Pressable
            key={option.key}
            onPress={() => toggle(option.key)}
            accessibilityRole="checkbox"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: chosen }}
            aria-checked={chosen}
            style={({ pressed }) => [styles.chip, chosen ? styles.chipOn : styles.chipOff, pressed && styles.pressed]}>
            {chosen ? <Ionicons name="checkmark" size={14} color={colors.onPrimary} accessible={false} /> : null}
            <Label size={15} weight={600} color={chosen ? colors.onPrimary : colors.text}>
              {option.label}
            </Label>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Figma's drop-down box: the chosen travel area with a chevron; pressing it lists the choices under it. */
function TravelChoice({ value, onChange }: { value: VolunteerTravelArea; onChange: (value: VolunteerTravelArea) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.travel}>
      <Label size={15} weight={700} color={colors.textSecondary} header>
        {t('m.volunteer.travelArea')}
      </Label>
      <Pressable
        onPress={() => setOpen((shown) => !shown)}
        accessibilityRole="button"
        accessibilityLabel={`${t('m.volunteer.travelArea')}: ${t(`m.volunteer.travel_${value}`)}`}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.select, pressed && styles.pressed]}>
        <Label size={15} weight={500} color={colors.text} style={styles.flex}>
          {t(`m.volunteer.travel_${value}`)}
        </Label>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.text} accessible={false} />
      </Pressable>
      {open ? (
        <View style={styles.menu} accessibilityRole="radiogroup" accessibilityLabel={t('m.volunteer.travelArea')}>
          {TRAVEL.map((area) => {
            const chosen = area === value;
            return (
              <Pressable
                key={area}
                onPress={() => {
                  onChange(area);
                  setOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: chosen }}
                aria-checked={chosen}
                style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}>
                <Label size={15} weight={chosen ? 700 : 500} color={chosen ? colors.primary : colors.text} style={styles.flex}>
                  {t(`m.volunteer.travel_${area}`)}
                </Label>
                {chosen ? <Ionicons name="checkmark" size={18} color={colors.primary} accessible={false} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  block: { gap: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    minWidth: 68,
    paddingHorizontal: 12,
    borderRadius: 15,
  },
  chipOn: { backgroundColor: colors.primary },
  chipOff: { borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  travel: { gap: 8 },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  menu: { borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingHorizontal: 12 },
  optionPressed: { backgroundColor: colors.surfaceVariant },
  consent: { gap: 8 },
});
