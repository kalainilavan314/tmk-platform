import type { AppointmentContactPreference, AppointmentNeed, AppointmentSlot, RepresentativeDetail } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import {
  dateBadgeParts,
  figmaStyles,
  formatDate,
  formatTime,
  useApiAction,
  useApiQuery,
  useLanguage,
  useLocalized,
} from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { FilterChip } from '@/components/FilterChip';
import { StepScreen } from '@/components/StepScreen';
import { Label, Panel, RedButton, TextAction, TickRow } from '@/features/identity/parts';
import { FigmaField, Segmented } from '@/features/profile/parts';
import { CASE_REF, CONTACT_PREFERENCES, LIMITS, NEEDS, normalisePhone, PHONE, slotsByDay } from '@/features/representatives/labels';
import { useSlotPlace } from '@/features/representatives/SlotList';
import { api } from '@/lib/api';
import { errorMessage, problemsOf } from '@/lib/errors';

type Mode = AppointmentSlot['mode'];

/**
 * M42 Book an appointment: a free day and time, what to talk about, how to be contacted, any
 * accessibility or language needs (FR-APT-004) and, only if the member ticks consent, a case
 * reference (FR-APT-005). The booking then opens with reminders set for 24 hours and 1 hour before
 * (FR-APT-003). A time someone else has just taken is refused by the server, never double-booked.
 */
export default function BookAppointmentScreen() {
  const { t } = useTranslation();
  const { representativeId, slotId } = useLocalSearchParams<{ representativeId: string; slotId?: string }>();
  const representative = useApiQuery(() => api().getRepresentative(representativeId), [representativeId]);
  const back = () =>
    router.canGoBack() ? router.back() : router.replace({ pathname: '/representatives/[id]', params: { id: representativeId } });
  if (representative.data) return <BookingForm representative={representative.data} initialSlotId={slotId} onBack={back} onReload={representative.reload} />;
  return (
    <StepScreen title={t('m.representatives.bookScreenTitle')} steps={0} current={0} panelTop={42} onBack={back}>
      <FeatureQueryView feature="representatives" query={representative}>
        {() => null}
      </FeatureQueryView>
    </StepScreen>
  );
}

function BookingForm({
  representative,
  initialSlotId,
  onBack,
  onReload,
}: {
  representative: RepresentativeDetail;
  initialSlotId?: string;
  onBack: () => void;
  onReload: () => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const place = useSlotPlace();
  const modes = [...new Set(representative.slots.map((slot) => slot.mode))];
  const initial = representative.slots.find((slot) => slot.id === initialSlotId);
  const [mode, setMode] = useState<Mode>(initial?.mode ?? modes[0] ?? 'in_person');
  const days = slotsByDay(
    representative.slots.filter((slot) => slot.mode === mode),
    language,
  );
  const [day, setDay] = useState<string | null>(initial ? formatDate(initial.startsAt, language) : (days[0]?.[0] ?? null));
  const [slotIdChosen, setSlotIdChosen] = useState<string | null>(initial?.id ?? null);
  const daySlots = days.find(([key]) => key === day)?.[1] ?? [];
  const slot = representative.slots.find((item) => item.id === slotIdChosen) ?? null;

  const [topic, setTopic] = useState('');
  const [preference, setPreference] = useState<AppointmentContactPreference>('in_app');
  const [phone, setPhone] = useState('');
  const [needs, setNeeds] = useState<AppointmentNeed[]>([]);
  const [needsNote, setNeedsNote] = useState('');
  const [linkCase, setLinkCase] = useState(false);
  const [caseRef, setCaseRef] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const book = useApiAction(async () => {
    if (!slot) return;
    const booked = await api().bookAppointment({
      slotId: slot.id,
      topic: topic.trim(),
      contactPreference: preference,
      contactPhone: preference === 'in_app' ? null : normalisePhone(phone),
      needs,
      needsNote: needsNote.trim() || null,
      // FR-APT-005: with consent unticked, no case reference leaves the phone.
      caseRef: linkCase ? caseRef.trim().toUpperCase() : null,
      caseLinkConsent: linkCase,
    });
    router.replace({ pathname: '/representatives/appointments/[id]', params: { id: booked.id, booked: '1' } });
  });

  const problems = {
    slot: !slot,
    topic: topic.trim().length < LIMITS.topicMin,
    phone: preference !== 'in_app' && !PHONE.test(normalisePhone(phone)),
    caseRef: linkCase && !CASE_REF.test(caseRef.trim().toUpperCase()),
  };
  const slotTaken = problemsOf(book.error).some((code) => code === 'slot_taken' || code === 'slot_unavailable');
  const error = (problem: boolean, message: string) => (showErrors && problem ? message : null);
  const chooseMode = (next: Mode) => {
    setMode(next);
    const first = slotsByDay(
      representative.slots.filter((item) => item.mode === next),
      language,
    )[0];
    setDay(first?.[0] ?? null);
    setSlotIdChosen(null);
  };
  const toggleNeed = (need: AppointmentNeed, on: boolean) =>
    setNeeds((current) => (on ? [...current, need] : current.filter((item) => item !== need)));

  const when = slot ? `${dateBadgeParts(slot.startsAt, language).day} ${dateBadgeParts(slot.startsAt, language).month}, ${formatTime(slot.startsAt, language)}` : '';

  return (
    <StepScreen
      title={t('m.representatives.bookScreenTitle')}
      subtitle={localized(representative.displayNameEn, representative.displayNameTa)}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={onBack}
      footer={
        <View style={styles.footer}>
          <RedButton
            label={slot ? t('m.representatives.requestTime', { when }) : t('m.representatives.bookButton')}
            busy={book.busy}
            busyLabel={t('m.common.sending')}
            onPress={() => {
              if (Object.values(problems).some(Boolean)) {
                setShowErrors(true);
                return;
              }
              void book.run();
            }}
          />
          <TextAction label={t('m.representatives.manageBookings')} align="center" onPress={() => router.push('/representatives/appointments')} />
        </View>
      }>
      {representative.slots.length === 0 ? (
        <Panel tone="info">{`${t('m.representatives.noSlots')}. ${t('m.representatives.noSlotsBody')}`}</Panel>
      ) : (
        <>
          {modes.length > 1 ? (
            <>
              <Label size={15} weight={700} header>
                {t('m.representatives.how')}
              </Label>
              <Segmented
                label={t('m.representatives.how')}
                options={modes.map((key) => ({ key, label: t(`m.representatives.mode_${key}`) }))}
                selected={mode}
                onSelect={chooseMode}
              />
            </>
          ) : null}
          <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.representatives.day')}>
            {days.map(([key, items]) => {
              const parts = dateBadgeParts(items[0].startsAt, language);
              return (
                <FilterChip
                  key={key}
                  label={`${parts.day} ${parts.month}`}
                  selected={day === key}
                  onPress={() => {
                    setDay(key);
                    setSlotIdChosen(null);
                  }}
                />
              );
            })}
          </View>
          <Label size={15} weight={700} header>
            {t('m.representatives.time')}
          </Label>
          <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.representatives.time')}>
            {daySlots.map((item) => (
              <FilterChip key={item.id} label={formatTime(item.startsAt, language)} selected={slotIdChosen === item.id} onPress={() => setSlotIdChosen(item.id)} />
            ))}
          </View>
          {error(problems.slot, t('m.representatives.chooseTimeError')) ? (
            <Label size={13} weight={500} color={colors.error}>
              {t('m.representatives.chooseTimeError')}
            </Label>
          ) : null}
          {slot ? <Panel tone="grey" icon={slot.mode === 'phone_call' ? 'call-outline' : 'location-outline'}>{place(slot)}</Panel> : null}
        </>
      )}

      <FigmaField
        label={t('m.representatives.topic')}
        placeholder={t('m.representatives.topicHint', { min: LIMITS.topicMin })}
        value={topic}
        multiline
        maxLength={LIMITS.topicMax}
        onChangeText={setTopic}
        error={error(problems.topic, t('m.representatives.topicError', { min: LIMITS.topicMin }))}
      />

      <Label size={15} weight={700} header>
        {t('m.representatives.contactPreference')}
      </Label>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.representatives.contactPreference')}>
        {CONTACT_PREFERENCES.map((key) => (
          <FilterChip key={key} label={t(`m.representatives.contact_${key}`)} selected={preference === key} onPress={() => setPreference(key)} />
        ))}
      </View>
      {preference === 'in_app' ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.representatives.inAppHint')}
        </Label>
      ) : (
        <FigmaField
          label={t('m.representatives.phone')}
          placeholder={t('m.representatives.phoneHint')}
          value={phone}
          keyboardType="phone-pad"
          maxLength={16}
          onChangeText={setPhone}
          error={error(problems.phone, t('m.representatives.phoneError'))}
        />
      )}

      <Label size={15} weight={700} header>
        {t('m.representatives.needs')}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {t('m.representatives.needsIntro')}
      </Label>
      {NEEDS.map((need) => (
        <TickRow key={need} label={t(`m.representatives.need_${need}`)} checked={needs.includes(need)} onChange={(on) => toggleNeed(need, on)} />
      ))}
      <FigmaField label={t('m.representatives.needsNote')} value={needsNote} maxLength={LIMITS.needsNoteMax} onChangeText={setNeedsNote} />

      <Label size={15} weight={700} header>
        {t('m.representatives.caseTitle')}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {t('m.representatives.caseIntro')}
      </Label>
      <TickRow checked={linkCase} onChange={setLinkCase} label={t('m.representatives.caseConsent')} />
      {linkCase ? (
        <FigmaField
          label={t('m.representatives.caseRef')}
          placeholder={t('m.representatives.caseRefHint')}
          value={caseRef}
          autoCapitalize="characters"
          maxLength={30}
          onChangeText={setCaseRef}
          error={error(problems.caseRef, t('m.representatives.caseRefError'))}
        />
      ) : null}

      <Panel tone="grey">{t('m.representatives.privacy')}</Panel>
      {book.error ? <Panel tone="amber">{errorMessage(t, book.error, 'representatives')}</Panel> : null}
      {slotTaken ? (
        <TextAction
          label={t('m.representatives.chooseAnother')}
          onPress={() => {
            setSlotIdChosen(null);
            onReload();
          }}
        />
      ) : null}
    </StepScreen>
  );
}

const styles = figmaStyles({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  footer: { gap: 14 },
});
