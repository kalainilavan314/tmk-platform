import type { SafetyHelpNeed, SafetyHelpReceipt } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiAction, useMember } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { AreaFields, NO_AREA, type AreaChoice } from '@/features/area/AreaFields';
import { chosenArea } from '@/features/area/chosenArea';
import { Card, Label, Panel, RedButton, TickRow } from '@/features/identity/parts';
import { FigmaField } from '@/features/profile/parts';
import { CALL_FIRST, HELP_LIMITS, HELP_NEEDS, OFFLINE_EMERGENCY_CONTACTS } from '@/features/safety/labels';
import { NotDispatchNotice } from '@/features/safety/NotDispatchNotice';
import { EmergencyNumbers } from '@/features/support/EmergencyNumbers';
import { PHONE } from '@/features/support/labels';
import { api } from '@/lib/api';
import { errorMessage, featureClosed } from '@/lib/errors';

/**
 * M36 Emergency help request. The emergency numbers and the statement that this app sends no help come
 * first and work without a connection. The request becomes an urgent Community Support case that the
 * people screening requests in the area are told about at once (FR-DIS-007). Anyone signed in may ask;
 * membership, donations and political support are never asked about (BR-102).
 */
export default function EmergencyHelpScreen() {
  const { t } = useTranslation();
  const member = useMember();
  const { alertId } = useLocalSearchParams<{ alertId?: string }>();
  const [need, setNeed] = useState<SafetyHelpNeed | null>(null);
  const [people, setPeople] = useState('1');
  const [details, setDetails] = useState('');
  const [fullName, setFullName] = useState(member.fullName ?? '');
  const [phone, setPhone] = useState('');
  const [elsewhere, setElsewhere] = useState(false);
  const [area, setArea] = useState<AreaChoice>(NO_AREA);
  const [consent, setConsent] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [receipt, setReceipt] = useState<SafetyHelpReceipt | null>(null);

  const count = Number(people);
  const problems = {
    need: !need,
    people: !/^\d{1,3}$/.test(people.trim()) || count < 1 || count > HELP_LIMITS.peopleMax,
    details: details.trim().length < HELP_LIMITS.detailsMin,
    name: fullName.trim().length < HELP_LIMITS.nameMin,
    phone: phone.trim() !== '' && !PHONE.test(phone.trim()),
    area: elsewhere && !area.district,
    consent: !consent,
  };
  const send = useApiAction(async () => {
    if (!need) return;
    const sent = await api().requestEmergencyHelp({
      need,
      people: count,
      details: details.trim(),
      fullName: fullName.trim(),
      phone: phone.trim() || null,
      area: elsewhere ? chosenArea(area) : null,
      alertId: alertId || null,
      consent,
    });
    setReceipt(sent);
  });
  const submit = () => {
    if (Object.values(problems).some(Boolean)) {
      setShowErrors(true);
      return;
    }
    void send.run();
  };
  const close = () => (router.canGoBack() ? router.back() : router.replace('/alerts'));
  const closed = featureClosed(send.error);
  const error = (problem: boolean, message: string) => (showErrors && problem ? message : null);

  const footer = receipt ? (
    <RedButton label={t('m.safety.followRequest')} onPress={() => router.replace({ pathname: '/support/[id]', params: { id: receipt.caseId } })} />
  ) : closed ? undefined : (
    <RedButton label={t('m.safety.sendHelp')} busy={send.busy} busyLabel={t('m.common.sending')} onPress={submit} />
  );

  return (
    <StepScreen
      title={t('m.safety.title')}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={close}
      backIcon="close"
      footer={footer}>
      <EmergencyNumbers contacts={[...OFFLINE_EMERGENCY_CONTACTS]} lead={t('m.safety.callNow')} />
      <NotDispatchNotice />

      {receipt ? (
        <Card style={styles.card}>
          <Label size={15} weight={700} header>
            {t('m.safety.helpSentTitle')}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {t('m.safety.helpSentBody', { ref: receipt.caseRef })}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {t('m.safety.helpSentNotDispatch')}
          </Label>
        </Card>
      ) : closed ? (
        <Panel tone="info">{`${t('m.safety.notOpenTitle')}. ${t('m.safety.notOpenBody')}`}</Panel>
      ) : (
        <>
          <Label size={15} weight={700} header>
            {t('m.safety.needLabel')}
          </Label>
          <View style={styles.needs} accessibilityRole="radiogroup" accessibilityLabel={t('m.safety.needLabel')}>
            {HELP_NEEDS.map((key) => (
              <NeedChoice key={key} label={t(`m.safety.need_${key}`)} selected={need === key} onPress={() => setNeed(key)} />
            ))}
          </View>
          {showErrors && problems.need ? (
            <Label size={13} weight={500} color={colors.error}>
              {t('m.safety.needError')}
            </Label>
          ) : null}
          {need && CALL_FIRST.has(need) ? <Panel tone="amber">{t(`m.safety.callFirst_${need}`)}</Panel> : null}

          <FigmaField
            label={t('m.safety.peopleLabel')}
            value={people}
            keyboardType="number-pad"
            maxLength={3}
            onChangeText={setPeople}
            error={error(problems.people, t('m.safety.peopleError', { max: HELP_LIMITS.peopleMax }))}
          />
          <FigmaField
            label={t('m.safety.detailsLabel')}
            placeholder={t('m.safety.detailsHint', { min: HELP_LIMITS.detailsMin })}
            value={details}
            multiline
            maxLength={HELP_LIMITS.detailsMax}
            onChangeText={setDetails}
            error={error(problems.details, t('m.safety.detailsError', { min: HELP_LIMITS.detailsMin }))}
          />
          <FigmaField
            label={t('m.safety.nameLabel')}
            placeholder={t('m.safety.nameHint')}
            value={fullName}
            maxLength={HELP_LIMITS.nameMax}
            autoCapitalize="words"
            onChangeText={setFullName}
            error={error(problems.name, t('m.safety.nameError'))}
          />
          <FigmaField
            label={t('m.safety.phoneLabelOptional')}
            placeholder={t('m.safety.phoneHint')}
            value={phone}
            keyboardType="phone-pad"
            maxLength={16}
            onChangeText={setPhone}
            error={error(problems.phone, t('m.safety.phoneError'))}
          />
          <TickRow checked={elsewhere} onChange={setElsewhere} label={t('m.safety.elsewhere')} />
          {elsewhere ? (
            <AreaFields value={area} onChange={setArea} error={error(problems.area, t('m.safety.areaError'))} />
          ) : (
            <Label size={13} color={colors.textMuted}>
              {t('m.safety.homeAreaUsed')}
            </Label>
          )}
          <TickRow checked={consent} onChange={setConsent} label={t('m.safety.consentLabel')} />
          {showErrors && problems.consent ? (
            <Label size={13} weight={500} color={colors.error}>
              {t('m.safety.consentError')}
            </Label>
          ) : null}
          <Panel tone="grey">{t('m.safety.neverDepends')}</Panel>
          {send.error ? <Panel tone="amber">{errorMessage(t, send.error, 'safety')}</Panel> : null}
        </>
      )}
    </StepScreen>
  );
}

/** M36's help choices: a white box with a fine edge, red with white words when chosen. */
function NeedChoice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      aria-checked={selected}
      style={({ pressed }) => [styles.need, selected && styles.needOn, pressed && styles.pressed]}>
      <Label size={15} weight={700} color={selected ? colors.onPrimary : colors.text}>
        {label}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  card: { paddingHorizontal: 14, paddingVertical: 14, gap: 6 },
  needs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  need: {
    flexBasis: '45%',
    flexGrow: 1,
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  needOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { opacity: 0.85 },
});
