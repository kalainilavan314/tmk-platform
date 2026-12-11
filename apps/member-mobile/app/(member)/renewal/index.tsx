import type { MyRenewal } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import { Fragment, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useApiAction, useApiQuery, useLanguage, useMember, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, Panel, Pill, RedButton, TickRow } from '@/features/identity/parts';
import { FigmaField, SettingsCard } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * M33 Membership renewal (FR-RNW-001 to 003, 009, BR-136, OD-43): once a year the member confirms
 * that their mobile number and area are still right. No document, ID photo or selfie is ever asked
 * for. A changed number is confirmed by a code on the recovery-number screen before it counts; a
 * changed area goes through the area-change request. After the 60-day grace period the membership
 * lapses, and confirming here makes it Active again.
 */
export default function RenewalScreen() {
  const { t } = useTranslation();
  const member = useMember();
  const language = useLanguage();
  const renewal = useApiQuery(() => api().getMyRenewal());
  useReloadOnFocus(renewal.reload);
  const [done, setDone] = useState<'confirmed' | 'reactivated' | null>(null);
  const [contact, setContact] = useState(false);
  const [area, setArea] = useState(false);
  const confirm = useApiAction(async () => {
    const data = renewal.data;
    if (!data) return;
    await api().confirmRenewal(contact, area);
    setDone(data.reactivation ? 'reactivated' : 'confirmed');
    renewal.reload();
  });

  const data = renewal.data;
  const ready = Boolean(data?.canConfirm && data.contactOnRecord && contact && (area || data.areaChangeOpen));
  const footer = data?.canConfirm ? (
    <RedButton
      label={data.reactivation ? t('m.renewal.reactivate') : t('m.renewal.renewNowShort')}
      busy={confirm.busy}
      busyLabel={t('m.common.sending')}
      disabled={!ready}
      onPress={() => void confirm.run()}
    />
  ) : undefined;

  return (
    <StepScreen
      title={t('m.renewal.renewTitle')}
      subtitle={member.memberCode}
      steps={0}
      current={0}
      panelTop={56}
      gap={16}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      footer={footer}
      onRefresh={renewal.reload}
      refreshing={renewal.loading && renewal.data !== undefined}>
      <FeatureQueryView feature="renewal" query={renewal}>
        {(loaded) => (
          <>
            {done ? (
              <Panel tone="info" icon="checkmark-circle-outline">
                <Label size={13} color={identityColors.infoText}>
                  <Label size={13} weight={700} color={identityColors.infoText}>
                    {done === 'reactivated' ? t('m.renewal.reactivatedTitle') : t('m.renewal.confirmedTitle')}
                  </Label>
                  {loaded.cycle ? `  ${t('m.renewal.confirmedBody', { date: formatDate(loaded.cycle.dueOn, language) })}` : ''}
                </Label>
              </Panel>
            ) : null}
            <RenewalBody data={loaded} contact={contact} area={area} onContact={setContact} onArea={setArea} />
            {confirm.error ? <Panel tone="amber">{errorMessage(t, confirm.error, 'renewal')}</Panel> : null}
            <SettingsCard
              rows={[
                {
                  title: t('m.renewal.certificatesRow'),
                  detail: t('m.renewal.certificatesHint'),
                  icon: 'ribbon-outline',
                  tile: { background: identityColors.amberPanel, color: identityColors.amberText },
                  onPress: () => router.push('/renewal/certificates' as Href),
                },
              ]}
            />
          </>
        )}
      </FeatureQueryView>
    </StepScreen>
  );
}

function RenewalBody({
  data,
  contact,
  area,
  onContact,
  onArea,
}: {
  data: MyRenewal;
  contact: boolean;
  area: boolean;
  onContact: (value: boolean) => void;
  onArea: (value: boolean) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  if (!data.applies || !data.cycle || !data.phase) {
    return <Panel tone="info">{t(`m.renewal.notApplies_${data.reason ?? 'membership_pending'}`)}</Panel>;
  }
  const cycle = data.cycle;
  const date = (iso: string) => formatDate(iso, language);
  const daysLeft = Math.max(0, Math.ceil((Date.parse(cycle.dueOn) - Date.now()) / DAY_MS));
  const areaName = [data.gnName, data.dsName, data.districtName].filter(Boolean).join(', ') || t('m.renewal.notGiven');

  return (
    <>
      <PhasePanel data={data} daysLeft={daysLeft} date={date} />

      {data.canConfirm ? (
        <>
          <Label size={22} weight={700} header>
            {t('m.renewal.confirmDetails')}
          </Label>
          {data.contactOnRecord && data.mobileMasked ? (
            <FigmaField
              label={t('m.renewal.mobileLabel')}
              value={data.mobileMasked}
              trailing={contact ? <Pill tone="green" tick label={t('m.renewal.same')} /> : null}
              action={{ label: t('m.renewal.change'), onPress: () => router.push('/profile/recovery-number') }}
            />
          ) : (
            <>
              <Panel tone="amber">{t('m.renewal.contactMissing')}</Panel>
              <FigmaField
                label={t('m.renewal.mobileLabel')}
                value=""
                placeholder={t('m.renewal.notGiven')}
                action={{ label: t('m.renewal.confirmNumber'), onPress: () => router.push('/profile/recovery-number') }}
              />
            </>
          )}
          <FigmaField
            label={t('m.renewal.areaLabel')}
            value={areaName}
            action={data.areaChangeOpen ? undefined : { label: t('m.renewal.iMoved'), onPress: () => router.push('/profile/area') }}
          />
          {data.areaChangeOpen ? <Panel tone="info">{t('m.renewal.areaChangeOpen')}</Panel> : null}
          {data.contactOnRecord ? <TickRow checked={contact} onChange={onContact} label={t('m.renewal.contactStill')} /> : null}
          {data.areaChangeOpen ? null : <TickRow checked={area} onChange={onArea} label={t('m.renewal.areaStill')} />}
          <Card style={styles.facts}>
            <FactRow label={t('m.renewal.newValidity')} value={t('m.renewal.twelveMonths')} />
          </Card>
          <Label size={13} color={colors.textMuted}>
            {t('m.renewal.noDocuments')}
          </Label>
        </>
      ) : null}

      {data.history.length > 0 ? (
        <Card style={styles.facts}>
          <Label size={15} weight={700} header>
            {t('m.renewal.history')}
          </Label>
          {data.history.map((past) => (
            <Fragment key={past.id}>
              <Divider />
              <Label size={13} color={colors.textMuted}>
                {past.state === 'confirmed' && past.confirmedAt
                ? t('m.renewal.history_confirmed', { date: date(past.confirmedAt) })
                : past.lapsedAt
                  ? t('m.renewal.history_lapsed', { date: date(past.lapsedAt) })
                  : t('m.renewal.dueOn', { date: date(past.dueOn) })}
              </Label>
            </Fragment>
          ))}
        </Card>
      ) : null}
    </>
  );
}

/** The strip at the top: when the renewal opens, how many days are left, the grace period or the lapse. */
function PhasePanel({ data, daysLeft, date }: { data: MyRenewal; daysLeft: number; date: (iso: string) => string }) {
  const { t } = useTranslation();
  const cycle = data.cycle;
  if (!cycle) return null;
  switch (data.phase) {
    case 'upcoming':
      return <Panel tone="info">{t('m.renewal.opensOn', { date: date(cycle.opensOn) })}</Panel>;
    case 'due':
      return (
        <Panel tone="amber" icon="information-circle-outline">
          <Label size={13} color={identityColors.amberText}>
            <Label size={13} weight={700} color={identityColors.amberText}>
              {t('m.renewal.daysLeft', { count: daysLeft })}
            </Label>
            {`  ${t('m.renewal.validTo', { date: date(cycle.dueOn) })}`}
          </Label>
        </Panel>
      );
    case 'grace':
      return <Panel tone="amber">{t('m.renewal.graceBanner', { due: date(cycle.dueOn), end: date(cycle.graceEndsOn) })}</Panel>;
    case 'lapsed':
      return <Panel tone="amber">{t('m.renewal.lapsedBanner')}</Panel>;
    case 'confirmed':
      return <Panel tone="info" icon="checkmark-circle-outline">{t('m.renewal.confirmedBody', { date: date(cycle.dueOn) })}</Panel>;
    default:
      return null;
  }
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.factRow}>
      <Label size={15} color={colors.textMuted}>
        {label}
      </Label>
      <Label size={15} weight={700}>
        {value}
      </Label>
    </View>
  );
}

const styles = figmaStyles({
  facts: { paddingHorizontal: 10, paddingVertical: 12, gap: 8 },
  factRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
});
