import Ionicons from '@expo/vector-icons/Ionicons';
import type { SupportCategory, SupportHome, SupportRequestInput } from '@my-people/api-client';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px, useApiAction } from '@my-people/mobile-ui';

import { AreaFields, NO_AREA, type AreaChoice } from '@/features/area/AreaFields';
import { chosenArea } from '@/features/area/chosenArea';
import { Label, Panel, PlainButton, RedButton, TickRow } from '@/features/identity/parts';
import { FigmaField } from '@/features/profile/parts';
import { EmergencyNumbers } from '@/features/support/EmergencyNumbers';
import { LIMITS, PHONE } from '@/features/support/labels';
import { errorMessage, problemsOf } from '@/lib/errors';

type Step = 'danger' | 'emergency' | 'form';

type Props = {
  contacts: SupportHome['emergencyContacts'];
  categories: SupportCategory[];
  initialCategory: SupportCategory | null;
  /**
   * The public web form, for people without an account: the team can only call back, so a phone is
   * required, and with no profile area to fall back on, at least the district is too.
   */
  publicForm?: boolean;
  /** Sends the request; the caller shows what comes next. */
  onSend: (input: SupportRequestInput) => Promise<void>;
};

/**
 * M12 Ask for support, in the app and on the public web form. The first question is whether anyone is
 * in immediate danger; if so, the emergency numbers come again before anything else (FR-AST-003).
 * Nothing is sent without the person's consent to collect the case details (FR-AST-004), and
 * membership, party, donations or voting are never asked about. Figma's "How urgent is it?" and
 * "Who is it for?" are not asked: the request records neither.
 */
export function RequestFlow({ contacts, categories, initialCategory, publicForm = false, onSend }: Props) {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>('danger');
  const [emergency, setEmergency] = useState(false);

  if (step === 'danger') {
    return (
      <View style={styles.body}>
        <Label size={22} weight={700} header>
          {t('m.support.dangerQuestion')}
        </Label>
        <RedButton
          label={t('m.support.dangerYes')}
          icon="alert-circle-outline"
          onPress={() => {
            setEmergency(true);
            setStep('emergency');
          }}
        />
        <PlainButton
          label={t('m.support.dangerNo')}
          color={colors.text}
          onPress={() => {
            setEmergency(false);
            setStep('form');
          }}
        />
        <Panel tone="grey">{t('m.support.neverDepends')}</Panel>
      </View>
    );
  }

  if (step === 'emergency') {
    return (
      <View style={styles.body}>
        <EmergencyNumbers contacts={contacts} lead={t('m.support.emergencyNow')} />
        <PlainButton label={t('m.support.continueRequest')} icon="arrow-forward" color={colors.text} onPress={() => setStep('form')} />
      </View>
    );
  }

  return (
    <RequestForm
      categories={categories}
      emergency={emergency}
      initialCategory={initialCategory}
      publicForm={publicForm}
      onSend={onSend}
    />
  );
}

function RequestForm({
  categories,
  emergency,
  initialCategory,
  publicForm,
  onSend,
}: {
  categories: SupportCategory[];
  emergency: boolean;
  initialCategory: SupportCategory | null;
  publicForm: boolean;
  onSend: (input: SupportRequestInput) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [category, setCategory] = useState<SupportCategory | null>(initialCategory ?? (emergency ? 'emergency_needs' : null));
  const [summary, setSummary] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [household, setHousehold] = useState('');
  const [area, setArea] = useState<AreaChoice>(NO_AREA);
  const [consent, setConsent] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const send = useApiAction(async () => {
    if (!category) return;
    await onSend({
      category,
      summary: summary.trim(),
      emergency,
      consent,
      fullName: fullName.trim(),
      phone: phone.trim() || null,
      household: household.trim() || null,
      area: chosenArea(area),
    });
  });

  const problems = {
    category: !category,
    summary: summary.trim().length < LIMITS.summaryMin,
    name: fullName.trim().length < LIMITS.nameMin,
    phoneMissing: publicForm && phone.trim() === '',
    phone: phone.trim() !== '' && !PHONE.test(phone.trim()),
    area: publicForm && !area.district,
    consent: !consent,
  };
  const submit = () => {
    if (Object.values(problems).some(Boolean)) {
      setShowErrors(true);
      return;
    }
    void send.run();
  };
  // The in-app words for "unknown_area" point at the profile area, which the public form does not have.
  const failure =
    send.error && publicForm && problemsOf(send.error).includes('unknown_area')
      ? t('m.support.publicUnknownArea')
      : send.error
        ? errorMessage(t, send.error, 'support')
        : null;
  let phoneError: string | null = null;
  if (showErrors && problems.phoneMissing) phoneError = t('m.support.phoneRequired');
  else if (showErrors && problems.phone) phoneError = t('m.support.phoneError');

  return (
    <View style={styles.body}>
      {emergency ? <Panel tone="amber">{t('m.support.emergencyFlagged')}</Panel> : null}

      <View style={styles.field}>
        <FieldLabel>{t('m.support.whatDoYouNeed')}</FieldLabel>
        <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.support.whatDoYouNeed')}>
          {categories.map((key) => (
            <CategoryChip key={key} label={t(`m.support.category_${key}`)} chosen={category === key} onPress={() => setCategory(key)} />
          ))}
        </View>
        {showErrors && problems.category ? <ErrorText>{t('m.support.categoryError')}</ErrorText> : null}
      </View>

      <FigmaField
        label={t('m.support.tellBriefly')}
        value={summary}
        onChangeText={setSummary}
        placeholder={t('m.support.tellBrieflyHint')}
        maxLength={LIMITS.summaryMax}
        multiline
        error={showErrors && problems.summary ? t('m.support.atLeast', { min: LIMITS.summaryMin }) : null}
      />
      <FigmaField
        label={t('m.support.whoNeedsHelp')}
        value={fullName}
        onChangeText={setFullName}
        placeholder={t('m.support.name')}
        maxLength={LIMITS.nameMax}
        autoCapitalize="words"
        error={showErrors && problems.name ? t('m.support.nameError') : null}
      />
      <FigmaField
        label={t('m.support.household')}
        value={household}
        onChangeText={setHousehold}
        placeholder={t('m.support.householdHint')}
        maxLength={LIMITS.householdMax}
      />
      <View style={styles.field}>
        <FigmaField
          label={t('m.support.safeContact')}
          value={phone}
          onChangeText={setPhone}
          placeholder={t('m.support.phone')}
          maxLength={16}
          keyboardType="phone-pad"
          error={phoneError}
        />
        <Label size={13} color={colors.textMuted}>
          {publicForm ? t('m.support.phoneHintPublic') : t('m.support.phoneHint')}
        </Label>
      </View>

      <View style={styles.field}>
        <FieldLabel>{t('m.support.area')}</FieldLabel>
        <Label size={13} color={colors.textMuted}>
          {publicForm ? t('m.support.areaHintPublic') : t('m.support.areaHint')}
        </Label>
        <AreaFields value={area} onChange={setArea} />
        {showErrors && problems.area ? <ErrorText>{t('m.support.districtRequired')}</ErrorText> : null}
      </View>

      <View style={styles.field}>
        <TickRow checked={consent} onChange={setConsent} label={t('m.support.consent')} />
        <Label size={13} color={colors.textMuted}>
          {t('m.support.consentNote')}
        </Label>
        {showErrors && problems.consent ? <ErrorText>{t('m.support.consentError')}</ErrorText> : null}
      </View>

      {failure ? <ErrorText>{failure}</ErrorText> : null}
      <RedButton label={t('m.support.sendConfidential')} busy={send.busy} busyLabel={t('m.common.saving')} disabled={!consent} onPress={submit} />
      <Panel tone="grey">{t('m.support.neverDepends')}</Panel>
    </View>
  );
}

function FieldLabel({ children }: { children: string }) {
  return (
    <Label size={15} weight={700} color={identityColors.sectionLabel}>
      {children}
    </Label>
  );
}

function ErrorText({ children }: { children: string }) {
  return (
    <Label size={13} weight={500} color={colors.error}>
      {children}
    </Label>
  );
}

/** M12's 41 px chip: red with white words once chosen, white with a grey edge otherwise. */
function CategoryChip({ label, chosen, onPress }: { label: string; chosen: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected: chosen }}
      aria-checked={chosen}
      style={({ pressed }) => [styles.chip, chosen && styles.chipOn, pressed && styles.pressed]}>
      {chosen ? <Ionicons name="checkmark" size={px(15)} color={colors.onPrimary} accessible={false} /> : null}
      <Label size={15} weight={700} color={chosen ? colors.onPrimary : identityColors.black}>
        {label}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  body: { gap: 18 },
  field: { gap: 8 },
  pressed: { opacity: 0.8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 11 },
  chip: {
    minHeight: 41,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 18,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.chipEdge,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
