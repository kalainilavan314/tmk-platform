import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import {
  AppText,
  Button,
  Notice,
  SegmentedControl,
  TextField,
  fontFamilyFor,
  useApiAction,
  useLanguage,
  useSession,
  figmaStyles,
  px,
} from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { AreaFields, NO_AREA, type AreaChoice } from '@/features/area/AreaFields';
import { AreaMap } from '@/features/area/AreaMap';
import { accountNumber, IdRouteFields, type IdNumber } from '@/features/auth/IdRouteFields';
import { nicDetails } from '@/features/auth/nicDetails';
import { PASSWORD_MIN, PasswordStrength } from '@/features/auth/PasswordStrength';
import { SignUpPhone } from '@/features/auth/SignUpPhone';
import { api } from '@/lib/api';
import { errorMessage, problemsOf } from '@/lib/errors';

type Gender = 'male' | 'female' | 'other' | 'skip';
type Step = 1 | 2 | 3;

// Figma counts the account as step 1 of 4 (the identity photos and review follow after sign-up).
const SIGN_UP_STEPS = 4;
const PROFILE_STEPS = 2;
const DAY_MONTH_YEAR = /^(\d{2})\/(\d{2})\/(\d{4})$/;
// The API's NIC rule after it removes spaces and upper-cases (registration/rules.py), checked
// on the first screen so a mistyped number is caught there, not after the area.
const NIC = /^(\d{9}[VX]|\d{12})$/;
// Characters no name on an ID carries; anything else (Tamil, initials, hyphens) passes.
// The API's check (registration/rules.py); it decides, this only flags a typo early.
const EMAIL = /^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/;
const NOT_IN_NAMES = /[\d@#$%^&*_=+<>{}[\]|\\/:;"~!?]/;

// Where each refused field lives, so a refusal opens the screen that needs fixing.
const STEP_OF_PROBLEM: Record<string, Step> = {
  invalid_id_number: 1,
  invalid_passport_country: 1,
  invalid_name: 1,
  password_too_short: 1,
  password_too_long: 1,
  password_too_common: 1,
  password_contains_id_number: 1,
  dob_in_future: 2,
  dob_too_early: 2,
  under_minimum_age: 2,
  phone_confirmation_expired: 2,
  phone_unavailable: 2,
  invalid_email: 2,
  area_incomplete: 3,
  unknown_area: 3,
};

/** 09/09/1999 → 1999-09-09, or null when the text is not a whole date yet. */
function isoDate(text: string): string | null {
  const match = DAY_MONTH_YEAR.exec(text.trim());
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

/** 1999-09-09 → 09/09/1999 */
function dayMonthYear(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

/**
 * Sign-up as the owner's Figma design draws it (5 December 2026): A03 "Create Account" (name, ID,
 * password with its strength meter, terms), A13 "Basic profile" (date of birth pre-filled from a NIC,
 * gender, mobile number confirmed by SMS code, email) and A14 "Your area" (map, "Suggest from my
 * location", district, DS and GN division, referral code). One registration call at the end; the API
 * checks everything again and names each problem (FR-AUTH-010 to 013, BR-016, 017, FR-REG-028).
 */
export default function RegisterScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { start } = useSession();
  // An invitation link (/join/<token>) opens this screen with its token as the referral code.
  const { referral: invited } = useLocalSearchParams<{ referral?: string }>();
  const [step, setStep] = useState<Step>(1);
  const [id, setId] = useState<IdNumber>({ route: 'nic', number: '', country: '' });
  const [fullName, setFullName] = useState('');
  const [dobText, setDobText] = useState('');
  const [dobFromNic, setDobFromNic] = useState(false);
  const [gender, setGender] = useState<Gender>('skip');
  const [area, setArea] = useState<AreaChoice>(NO_AREA);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [referral, setReferral] = useState(typeof invited === 'string' ? invited : '');
  const [phone, setPhone] = useState('');
  const [phoneProof, setPhoneProof] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [idFormatError, setIdFormatError] = useState(false);
  const font = (weight: 500 | 700) => ({ fontFamily: fontFamilyFor(language, weight) });

  const dob = isoDate(dobText);
  const submit = useApiAction(async () => {
    const account = accountNumber(id);
    const result = await api()
      .register({
        fullName: fullName.trim(),
        route: id.route,
        idNumber: 'nic' in account ? account.nic : account.passportNumber,
        passportCountry: 'nic' in account ? null : account.passportCountry,
        password,
        acceptTerms: true,
        language,
        dob,
        gender: gender === 'skip' ? null : gender,
        districtCode: area.district,
        dsCode: area.ds,
        gsCode: area.gn,
        referralCode: referral.trim() || null,
        surveyAnswers: {}, // the optional survey is offered later, never required (BR-019)
        phoneProof,
        email: email.trim() || null,
      })
      .catch((error: unknown) => {
        const steps = problemsOf(error).map((code) => STEP_OF_PROBLEM[code] ?? 3);
        if (steps.length > 0) setStep(Math.min(...steps) as Step);
        throw error;
      });
    await start(result);
  });

  const problems = problemsOf(submit.error);
  const problem = (...codes: string[]) => {
    const found = problems.find((code) => codes.includes(code));
    return found ? t(`m.problems.${found}`) : null;
  };
  const dobInvalid = dobText.trim() !== '' && dob === null;
  const emailInvalid = email.trim() !== '' && !EMAIL.test(email.trim());
  const nameLooksRight = fullName.trim().length >= 3 && !NOT_IN_NAMES.test(fullName);
  const canLeave = {
    1:
      id.number.trim() !== '' &&
      fullName.trim() !== '' &&
      (id.route === 'nic' || id.country.length === 3) &&
      password.length >= PASSWORD_MIN &&
      password === confirm &&
      accepted,
    2: !dobInvalid && !emailInvalid,
    3: true,
  }[step];

  const leaveAccount = () => {
    const nic = id.number.replace(/\s+/g, '').toUpperCase();
    if (id.route === 'nic' && !NIC.test(nic)) {
      setIdFormatError(true);
      return;
    }
    // Pre-fill A13 from the NIC unless the member has already typed a date of their own.
    const details = id.route === 'nic' ? nicDetails(nic) : null;
    if (details && (dobText === '' || dobFromNic)) {
      setDobText(dayMonthYear(details.dob));
      setDobFromNic(true);
      if (gender === 'skip') setGender(details.gender);
    }
    setStep(2);
  };

  const back = () => {
    if (step > 1) setStep((step - 1) as Step);
    else if (router.canGoBack()) router.back();
    else router.replace('/welcome');
  };

  const errors = (
    <>
      {submit.error && problems.length === 0 ? <Notice tone="error">{errorMessage(t, submit.error)}</Notice> : null}
      {problems.length > 0 ? <Notice tone="error">{t('m.errors.registration_refused')}</Notice> : null}
    </>
  );

  if (step === 1) {
    return (
      <StepScreen
        title={t('m.register.title')}
        subtitle={t('m.register.stepAccount', { step: 1, total: SIGN_UP_STEPS })}
        steps={SIGN_UP_STEPS}
        current={1}
        onBack={back}
        gap={37}
        footer={
          <>
            <Button label={t('m.common.continue')} disabled={!canLeave} onPress={leaveAccount} />
            <Pressable
              onPress={() => router.replace('/sign-in')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.plain, pressed && styles.plainPressed]}>
              <Text style={[styles.plainText, font(700)]}>{t('m.register.haveAccount')}</Text>
            </Pressable>
          </>
        }>
        <View style={styles.form}>
          <TextField
            label={t('m.register.nameLabel')}
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
            autoComplete="name"
            success={nameLooksRight ? t('m.register.nameOk') : null}
            error={problem('invalid_name')}
          />
          <IdRouteFields
            shortLabels
            value={id}
            onChange={(next) => {
              setId(next);
              setIdFormatError(false);
            }}
            error={idFormatError ? t('m.problems.invalid_id_number') : problem('invalid_id_number', 'invalid_passport_country')}
          />
          <View style={styles.password}>
            <TextField
              label={t('m.signIn.passwordLabel')}
              value={password}
              onChangeText={setPassword}
              secret
              autoComplete="new-password"
              textContentType="newPassword"
              error={problem('password_too_short', 'password_too_long', 'password_too_common', 'password_contains_id_number')}
            />
            <PasswordStrength password={password} />
          </View>
          <View style={styles.password}>
            <TextField
              label={t('m.register.confirmLabel')}
              value={confirm}
              onChangeText={setConfirm}
              secret
              autoComplete="new-password"
              error={confirm !== '' && confirm !== password ? t('m.register.mismatch') : null}
            />
            <Pressable
              onPress={() => setAccepted(!accepted)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: accepted }}
              aria-checked={accepted}
              style={styles.terms}>
              <Ionicons name={accepted ? 'checkbox' : 'square-outline'} size={px(24)} color={accepted ? colors.primary : colors.controlBorder} />
              {/* The two names are red as in Figma; the documents open from here once the owner publishes them. */}
              <Text style={[styles.termsText, font(500)]}>
                {t('m.register.termsStart')}
                <Text style={styles.termsName}>{t('m.register.termsLink')}</Text>
                {t('m.register.termsAnd')}
                <Text style={styles.termsName}>{t('m.register.privacyLink')}</Text>
                {t('m.register.termsEnd')}
              </Text>
            </Pressable>
          </View>
          {errors}
        </View>
      </StepScreen>
    );
  }

  if (step === 2) {
    return (
      <StepScreen
        title={t('m.register.profileTitle')}
        subtitle={t('m.register.profileStep', { step: 1, total: PROFILE_STEPS })}
        steps={PROFILE_STEPS}
        current={1}
        onBack={back}
        footer={<Button label={t('m.register.saveContinue')} disabled={!canLeave} onPress={() => setStep(3)} />}>
        <View style={styles.profile}>
          <TextField
            label={t('m.register.dobLabel')}
            hint={dobFromNic ? t('m.register.dobFromNic') : t('m.register.dobHint')}
            optional
            value={dobText}
            onChangeText={(text) => {
              setDobText(text);
              setDobFromNic(false);
            }}
            placeholder="DD/MM/YYYY"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            trailing={<Ionicons name="calendar-outline" size={px(24)} color={colors.text} accessibilityElementsHidden importantForAccessibility="no" />}
            error={dobInvalid ? t('m.register.dobInvalid') : problem('dob_in_future', 'dob_too_early', 'under_minimum_age')}
          />
          <View style={styles.gender}>
            <SegmentedControl
              label={t('m.register.genderLabel')}
              options={[
                { key: 'female', label: t('m.register.genderFemale') },
                { key: 'male', label: t('m.register.genderMale') },
                { key: 'other', label: t('m.register.genderOther') },
              ]}
              selected={gender}
              onSelect={setGender}
            />
            <Pressable
              onPress={() => setGender('skip')}
              accessibilityRole="radio"
              accessibilityState={{ checked: gender === 'skip' }}
              aria-checked={gender === 'skip'}
              style={[styles.skip, gender === 'skip' && styles.skipActive]}>
              <Text style={[styles.skipText, gender === 'skip' && styles.skipTextActive, font(700)]}>{t('m.register.genderSkip')}</Text>
            </Pressable>
          </View>
          <SignUpPhone phone={phone} onChangePhone={setPhone} proof={phoneProof} onProof={setPhoneProof} />
          {problem('phone_confirmation_expired', 'phone_unavailable') ? (
            <Notice tone="error">{problem('phone_confirmation_expired', 'phone_unavailable')}</Notice>
          ) : null}
          <TextField
            label={t('m.register.emailLabel')}
            optional
            value={email}
            onChangeText={setEmail}
            placeholder={t('m.register.emailPlaceholder')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            error={emailInvalid ? t('m.register.emailInvalid') : problem('invalid_email')}
          />
          {errors}
        </View>
      </StepScreen>
    );
  }

  return (
    <StepScreen
      title={t('m.register.areaScreenTitle')}
      subtitle={t('m.register.profileStep', { step: 2, total: PROFILE_STEPS })}
      steps={PROFILE_STEPS}
      current={2}
      onBack={back}
      footer={
        <Button
          label={t('m.register.saveArea')}
          busy={submit.busy}
          busyLabel={t('m.common.sending')}
          disabled={!canLeave}
          onPress={() => void submit.run()}
        />
      }>
      <View style={styles.area}>
        <AreaMap area={area} onLocated={setArea} />
        <View style={styles.gnGroup}>
          <AreaFields value={area} onChange={setArea} error={problem('area_incomplete', 'unknown_area')} />
          <AppText step="secondary" tone="muted">
            {t('m.register.gnHint')}
          </AppText>
        </View>
        <TextField
          label={t('m.register.referralLabel')}
          optional
          value={referral}
          onChangeText={setReferral}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <View style={styles.note}>
          <Ionicons name="information-circle-outline" size={px(19)} color={colors.textMuted} accessibilityElementsHidden importantForAccessibility="no" />
          <Text style={[styles.noteText, { fontFamily: fontFamilyFor(language, 400) }]}>{t('m.register.areaChangeNote')}</Text>
        </View>
        {errors}
      </View>
    </StepScreen>
  );
}

const styles = figmaStyles({
  form: { gap: 23 },
  profile: { gap: 26 },
  password: { gap: 16 },
  terms: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  termsText: { flex: 1, color: colors.textMuted, fontSize: 15, lineHeight: 21 },
  termsName: { color: colors.primary },
  gender: { gap: 8 },
  skip: {
    alignSelf: 'flex-start',
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E7E2E0',
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipActive: { borderColor: colors.primary },
  skipText: { color: colors.text, fontSize: 15 },
  skipTextActive: { color: colors.primary },
  area: { gap: 16 },
  gnGroup: { gap: 5 },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 45,
    borderRadius: 10,
    paddingLeft: 16,
    paddingRight: 10,
    paddingVertical: 8,
    backgroundColor: colors.surfaceVariant,
  },
  noteText: { flex: 1, color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  plain: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  plainPressed: { backgroundColor: colors.surfaceVariant },
  plainText: { color: colors.text, fontSize: 18 },
});
