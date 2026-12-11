import type { Household } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { confirmAction, figmaStyles, useApiAction, useApiQuery, useLocalized } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { HouseholdHistory } from '@/features/household/HouseholdHistory';
import { adultsOf } from '@/features/household/labels';
import { MyDetailsCard } from '@/features/household/MyDetailsCard';
import { Card, Label, PlainButton } from '@/features/identity/parts';
import { SectionTitle, SettingsCard } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

const RULES = ['voluntary', 'mutual', 'single', 'purpose'] as const;

/**
 * Screen M10: Household Privacy & Consent / குடும்பத் தனியுரிமை & ஒப்புதல்
 * BRD v1.1 SC-22, FR-HH-010, BR-098 to BR-101; MP-FEA-002 §4.1 (OD-30 consent per purpose).
 * Caseworker visits are allowed by the head and withdrawn by any adult; every change is in the consent
 * history; each adult corrects their own details; anyone can leave. Figma's "Show me in this household",
 * "Use for relief planning" and "Download household data" are not shown: none of them exists yet.
 */
export default function HouseholdPrivacyScreen() {
  const { t } = useTranslation();
  const householdQuery = useApiQuery(() => api().getMyHousehold());
  const household = householdQuery.data;
  const ends = Boolean(household?.isHead) && (household ? adultsOf(household).length === 1 : false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/household'));
  const leave = useApiAction(async () => {
    await api().leaveHousehold();
    return true;
  });
  // The head of a household with other adults hands over and leaves; only the last adult ends it.
  const confirmLeave = async () => {
    const action = ends ? t('m.household.dissolveHousehold') : t('m.household.leaveHousehold');
    const confirmed = await confirmAction({
      title: action,
      message: ends ? t('m.household.dissolveConfirm') : t('m.household.leaveConfirm'),
      confirmLabel: action,
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (!confirmed) return;
    // Leave only when the withdrawal went through; a refusal stays here with its message.
    if (await leave.run()) router.replace('/household');
  };

  return (
    <StepScreen
      title={t('m.household.privacyTitle')}
      steps={0}
      current={0}
      panelTop={30}
      gap={14}
      onBack={back}
      onRefresh={householdQuery.reload}
      refreshing={householdQuery.loading && household !== undefined}
      footer={
        household ? (
          <PlainButton
            label={ends ? t('m.household.dissolveHousehold') : t('m.household.leaveHousehold')}
            color={colors.text}
            onPress={() => void confirmLeave()}
          />
        ) : undefined
      }>
      <QueryView query={householdQuery}>
        {(data) => (data ? <Consents household={data} onChanged={() => void householdQuery.reload()} /> : <Label size={15} color={colors.textMuted}>{t('m.household.emptyHousehold')}</Label>)}
      </QueryView>
      <AboutHouseholdData />
      {leave.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, leave.error)}
        </Label>
      ) : null}
      {household?.isHead && !ends ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.household.headLeaveNote')}
        </Label>
      ) : null}
    </StepScreen>
  );
}

function Consents({ household, onChanged }: { household: Household; onChanged: () => void }) {
  const { t } = useTranslation();
  const [correcting, setCorrecting] = useState(false);
  const me = household.members.find((member) => member.memberId === household.myMemberId);
  const allowed = Boolean(household.caseworkerConsentAt);
  const give = useApiAction(async () => {
    await api().giveCaseworkerConsent();
    onChanged();
  });
  const withdraw = useApiAction(async () => {
    await api().withdrawCaseworkerConsent();
    onChanged();
  });
  // The head allows caseworker visits; any confirmed adult can withdraw them (OD-30).
  const toggleVisits = async (on: boolean) => {
    const title = on ? t('m.household.caseworkerGive') : t('m.household.caseworkerWithdraw');
    const confirmed = await confirmAction({
      title,
      message: on ? t('m.household.caseworkerGiveConfirm') : t('m.household.caseworkerWithdrawConfirm'),
      confirmLabel: title,
      cancelLabel: t('m.common.cancel'),
      destructive: !on,
    });
    if (confirmed) void (on ? give.run() : withdraw.run());
  };
  const failure = give.error ?? withdraw.error;

  return (
    <>
      <SectionTitle>{t('m.household.myConsent')}</SectionTitle>
      <SettingsCard
        rows={[
          {
            title: t('m.household.needsVisits'),
            detail: allowed ? null : household.isHead ? t('m.household.caseworkerIntro') : t('m.household.caseworkerHeadOnly'),
            toggle: { value: allowed, onChange: (on) => void toggleVisits(on), disabled: !allowed && !household.isHead },
          },
        ]}
      />
      {failure ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, failure)}
        </Label>
      ) : null}
      <SectionTitle>{t('m.household.consentLogs')}</SectionTitle>
      <HouseholdHistory version={`${household.updatedAt}:${household.members.length}`} />
      {me ? (
        <>
          <SectionTitle>{t('m.household.myData')}</SectionTitle>
          <SettingsCard rows={[{ title: t('m.household.correctDetail'), icon: 'create-outline', onPress: () => setCorrecting(!correcting) }]} />
          {correcting ? <MyDetailsCard me={me} onSaved={onChanged} /> : null}
        </>
      ) : null}
    </>
  );
}

/** The household privacy notice from the server and the four household rules, opened on request. */
function AboutHouseholdData() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [open, setOpen] = useState(false);
  const notice = useApiQuery(() => api().getHouseholdPrivacyNotice());
  return (
    <>
      <SettingsCard rows={[{ title: t('m.household.privacyNoticeRow'), icon: 'document-text-outline', onPress: () => setOpen(!open) }]} />
      {open ? (
        <Card style={styles.notice}>
          <QueryView query={notice}>
            {(data) => (
              <>
                <Label size={15} weight={700} header>
                  {localized(data.titleEn, data.titleTa)}
                </Label>
                <Label size={13} color={colors.textMuted}>
                  {localized(data.noticeEn, data.noticeTa)}
                </Label>
              </>
            )}
          </QueryView>
          {RULES.map((rule) => (
            <View key={rule} style={styles.rule}>
              <Label size={13} weight={700}>
                {t(`m.household.rules.${rule}Title`)}
              </Label>
              <Label size={13} color={colors.textMuted}>
                {t(`m.household.rules.${rule}`)}
              </Label>
            </View>
          ))}
        </Card>
      ) : null}
    </>
  );
}

const styles = figmaStyles({
  notice: { gap: 10, paddingHorizontal: 12, paddingVertical: 14 },
  rule: { gap: 2, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border },
});
