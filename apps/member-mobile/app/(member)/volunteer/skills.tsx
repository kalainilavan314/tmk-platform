import Ionicons from '@expo/vector-icons/Ionicons';
import type { VolunteerAvailability, VolunteerSkills, VolunteerTravelArea } from '@my-people/api-client';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { BareTextInput, confirmAction, fontFamilyFor, Notice, useApiAction, useApiQuery, useLanguage, useLocalized, figmaStyles, px } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FieldError } from '@/components/FieldError';
import { StepScreen } from '@/components/StepScreen';
import { Label, TickRow } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

// The limits the API enforces (VolunteerProfileIn).
const MAX_SKILLS = 10;
const NOTES_MAX = 500;
// Figma's three free times; a time chosen before (evenings, public holidays) still shows until taken off.
const FIGMA_TIMES: VolunteerAvailability[] = ['weekday_mornings', 'weekday_afternoons', 'weekends'];
const TRAVEL: VolunteerTravelArea[] = ['my_gn', 'my_ds'];
// Changes are saved this long after the last tap or keystroke.
const SAVE_DELAY_MS = 800;

/**
 * H10 Volunteer skills, exactly as Figma draws it: Category (the skills), When are you free?, How far
 * can you travel?, Anything we should know? and the consent tick, with no Save button. Ticking the
 * box shares the profile with authorised coordinators (FR-VOL-003) and saves it; while it stays
 * ticked every change is saved by itself. Unticking it withdraws consent, which deletes the profile.
 */
export default function SkillsScreen() {
  const { t } = useTranslation();
  const skills = useApiQuery(() => api().getVolunteerSkills());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/volunteer'));
  return (
    <StepScreen title={t('m.volunteer.skillsTitle')} steps={0} current={0} panelTop={41} gap={11} onBack={back}>
      {skills.data ? (
        <SkillsForm data={skills.data} />
      ) : (
        <FeatureQueryView feature="volunteer" query={skills}>
          {() => null}
        </FeatureQueryView>
      )}
    </StepScreen>
  );
}

type Choice = {
  skills: string[];
  availability: VolunteerAvailability[];
  travelArea: VolunteerTravelArea;
  notes: string;
};

function SkillsForm({ data }: { data: VolunteerSkills }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const language = useLanguage();
  const [choice, setChoice] = useState<Choice>({
    skills: data.profile?.skills ?? [],
    availability: data.profile?.availability ?? [],
    travelArea: data.profile?.travelArea ?? 'my_gn',
    notes: data.profile?.notes ?? '',
  });
  // A saved profile exists only with consent, so the box starts ticked when there is one.
  const [consent, setConsent] = useState(data.profile !== null);
  const [saved, setSaved] = useState(false);
  const skipNextSave = useRef(true);

  const skillsMissing = choice.skills.length === 0;
  const tooManySkills = choice.skills.length > MAX_SKILLS;
  const timesMissing = choice.availability.length === 0;
  const complete = !skillsMissing && !tooManySkills && !timesMissing;

  const save = useApiAction(async (current: Choice) => {
    await api().saveVolunteerProfile({
      ...current,
      notes: current.notes.trim() || null,
      consent: true,
    });
    setSaved(true);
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
    setConsent(false);
    setSaved(false);
  });

  // While the box is ticked, save each complete change a moment after the member stops.
  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    setSaved(false);
    if (!consent || !complete) return;
    const timer = setTimeout(() => void save.run(choice), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
    // save.run is stable for this purpose; only the member's choices start a save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choice, consent]);

  const update = (change: (current: Choice) => Choice) => setChoice((current) => change(current));
  const onTick = (value: boolean) => {
    if (value) setConsent(true);
    else if (data.profile !== null || saved) void withdraw.run();
    else setConsent(false);
  };
  const times = [...FIGMA_TIMES, ...choice.availability.filter((time) => !FIGMA_TIMES.includes(time))].filter((time) =>
    data.availability.includes(time),
  );

  return (
    <>
      <View style={styles.form}>
        <View style={styles.choices}>
          <View style={styles.block}>
            <Label size={15} weight={700} color={colors.textSecondary} header>
              {t('m.volunteer.skillsHeading')}
            </Label>
            <MultiChips
              label={t('m.volunteer.skillsHeading')}
              selected={choice.skills}
              spread
              onChange={(next) =>
                update((current) => ({
                  ...current,
                  skills: next(current.skills),
                }))
              }
              options={data.skills.map((skill) => ({
                key: skill.key,
                label: localized(skill.nameEn, skill.nameTa),
              }))}
            />
            {consent && skillsMissing ? <FieldError text={t('m.volunteer.skillsError')} /> : null}
            {tooManySkills ? <FieldError text={t('m.volunteer.tooManySkills', { max: MAX_SKILLS })} /> : null}
          </View>

          <View style={styles.block}>
            <Label size={15} weight={700} color={colors.textSecondary} header>
              {t('m.volunteer.availability')}
            </Label>
            <MultiChips
              label={t('m.volunteer.availability')}
              selected={choice.availability}
              onChange={(next) =>
                update((current) => ({
                  ...current,
                  availability: next(current.availability),
                }))
              }
              options={times.map((key) => ({
                key,
                label: t(`m.volunteer.availability_${key}`),
              }))}
            />
            {consent && timesMissing ? <FieldError text={t('m.volunteer.availabilityError')} /> : null}
          </View>
        </View>

        <View style={styles.fields}>
          <TravelChoice value={choice.travelArea} onChange={(travelArea) => update((current) => ({ ...current, travelArea }))} />
          <View style={styles.field}>
            <Label size={15} weight={700} color={colors.textSecondary} header>
              {t('m.volunteer.notesLabel')}
            </Label>
            <BareTextInput
              value={choice.notes}
              onChangeText={(notes) => update((current) => ({ ...current, notes }))}
              placeholder={t('m.volunteer.notesPlaceholder')}
              placeholderTextColor={colors.text}
              multiline
              textAlignVertical="top"
              maxLength={NOTES_MAX}
              label={t('m.volunteer.notesLabel')}
              style={[styles.notes, { fontFamily: fontFamilyFor(language, 500) }]}
            />
          </View>
        </View>
      </View>

      <View style={styles.consent}>
        <TickRow checked={consent} onChange={onTick} disabled={withdraw.busy} label={t('m.volunteer.consent')} />
        {saved && consent ? (
          <Label size={13} color={colors.textMuted}>
            {t('m.volunteer.skillsSaved')}
          </Label>
        ) : null}
      </View>
      {(save.error ?? withdraw.error) ? <Notice tone="error">{errorMessage(t, save.error ?? withdraw.error, 'volunteer')}</Notice> : null}
    </>
  );
}

/**
 * Figma's skill and time buttons: red when chosen (a skill also shows a white tick), white with a fine edge
 * otherwise. Skills spread across each row as Figma lays them out; times sit 17 apart.
 */
function MultiChips<K extends string>({
  label,
  options,
  selected,
  onChange,
  spread = false,
}: {
  label: string;
  options: { key: K; label: string }[];
  selected: K[];
  /** Takes an update of the current choice, so two quick taps both count. */
  onChange: (update: (current: K[]) => K[]) => void;
  spread?: boolean;
}) {
  const toggle = (key: K) => onChange((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  const chip = (option: { key: K; label: string }, stretch: boolean) => {
    const chosen = selected.includes(option.key);
    return (
      <Pressable
        key={option.key}
        onPress={() => toggle(option.key)}
        accessibilityRole="checkbox"
        accessibilityLabel={option.label}
        accessibilityState={{ checked: chosen }}
        aria-checked={chosen}
        style={({ pressed }) => [
          styles.chip,
          spread ? (stretch ? styles.skillChipStretch : styles.skillChip) : styles.timeChip,
          chosen ? (spread ? styles.chipOnTicked : styles.chipOn) : styles.chipOff,
          pressed && styles.pressed,
        ]}>
        {chosen && spread ? <ChipTick /> : null}
        <Label size={15} weight={600} color={chosen ? colors.onPrimary : identityColors.black} align="center" style={styles.chipText}>
          {option.label}
        </Label>
      </Pressable>
    );
  };

  if (!spread) {
    return (
      <View style={[styles.chips, styles.chipsTimes]} accessibilityLabel={label}>
        {options.map((option) => chip(option, false))}
      </View>
    );
  }
  // Figma lays the skills out four to a row, each full row edge to edge; a long label wraps in its chip.
  const rows: { key: K; label: string }[][] = [];
  for (let index = 0; index < options.length; index += SKILLS_PER_ROW) rows.push(options.slice(index, index + SKILLS_PER_ROW));
  return (
    <View style={styles.skillRows} accessibilityLabel={label}>
      {rows.map((row) => (
        <View key={row[0].key} style={styles.skillRow}>
          {row.map((option) => chip(option, row.length === SKILLS_PER_ROW))}
        </View>
      ))}
    </View>
  );
}

const SKILLS_PER_ROW = 4;

/** Figma's 9 × 7 white tick on a chosen skill. */
function ChipTick() {
  return (
    <Svg width={px(11)} height={px(9)} viewBox="-0.75 -0.75 10.83 8.83">
      <Path
        d="M0 3.667L3.333 7L9.333 0"
        stroke={colors.onPrimary}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/** Figma's drop-down box: the chosen travel area with a chevron; pressing it lists the choices under it. */
function TravelChoice({ value, onChange }: { value: VolunteerTravelArea; onChange: (value: VolunteerTravelArea) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.field}>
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
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={px(18)} color={colors.text} accessible={false} />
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
                {chosen ? <Ionicons name="checkmark" size={px(18)} color={colors.primary} accessible={false} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  // Figma 63:2310: the chips 26 above the fields; inside, skills and times 24 apart, the fields 29.
  form: { gap: 26 },
  choices: { gap: 24 },
  fields: { gap: 29 },
  block: { gap: 13 },
  field: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  skillRows: { gap: 10 },
  skillRow: { flexDirection: 'row', gap: 11 },
  chipsTimes: { columnGap: 17 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    minWidth: 68,
    padding: 10,
    borderRadius: 15,
  },
  // Figma 63:2258: the skills fill each full row edge to edge (two rows of four).
  skillChip: { flexShrink: 1 },
  skillChipStretch: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto' },
  chipText: { flexShrink: 1 },
  timeChip: { minWidth: 111 },
  // A chosen chip makes room for its tick: 7 px before it, 9 after the words.
  chipOn: { backgroundColor: colors.primary },
  chipOnTicked: {
    backgroundColor: colors.primary,
    paddingLeft: 7,
    paddingRight: 9,
  },
  chipOff: {
    borderWidth: 1,
    borderColor: identityColors.cardEdgeStrong,
    backgroundColor: colors.card,
  },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  menu: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 12,
  },
  optionPressed: { backgroundColor: colors.surfaceVariant },
  notes: {
    height: 98,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    fontSize: 15,
    color: colors.text,
  },
  consent: { gap: 8 },
});
