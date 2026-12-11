import type { SafetyHome } from '@my-people/api-client';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import {
  figmaStyles,
  formatDate,
  formatDateTime,
  useApiQuery,
  useLanguage,
  useLocalized,
  useMember,
  useReloadOnFocus,
} from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { AreaFields, NO_AREA, type AreaChoice } from '@/features/area/AreaFields';
import { chosenArea } from '@/features/area/chosenArea';
import { useAreaName } from '@/features/area/useAreaName';
import { Card, Label, Panel, RedButton, TextAction } from '@/features/identity/parts';
import { SectionTitle, SettingsCard, type SettingRowProps } from '@/features/profile/parts';
import { AlertCard, AlertHero } from '@/features/safety/AlertCard';
import { OFFLINE_EMERGENCY_CONTACTS } from '@/features/safety/labels';
import { NotDispatchNotice } from '@/features/safety/NotDispatchNotice';
import { readSavedAlerts, saveAlerts } from '@/features/safety/savedAlerts';
import { ShelterCard } from '@/features/safety/ShelterCard';
import { EmergencyNumbers } from '@/features/support/EmergencyNumbers';
import { api } from '@/lib/api';
import { noAnswer } from '@/lib/errors';

/**
 * M35 Alerts and safety: the statement that this app relays official warnings and sends no help, the
 * emergency numbers, the current warnings for the member's home area (or an area they choose; never
 * GPS), nearby shelters from authorised sources, emergency help (M36) and relief volunteering. Open to
 * everyone signed in. The last alerts stay on the phone with their time for when the connection drops.
 */
export default function AlertsScreen() {
  const { t } = useTranslation();
  const [area, setArea] = useState<AreaChoice>(NO_AREA);
  const [choosing, setChoosing] = useState(false);
  const [alertId, setAlertId] = useState<string | undefined>(undefined);
  const chosen = chosenArea(area);
  const areaKey = chosen ? `${chosen.level}:${chosen.code}` : null;

  return (
    <StepScreen
      title={t('m.safety.title')}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      footer={
        <RedButton
          label={t('m.safety.requestHelp')}
          icon="call-outline"
          onPress={() => router.push({ pathname: '/alerts/help', params: alertId ? { alertId } : {} })}
        />
      }>
      {/* A fresh query for each area, so alerts of one area are never shown under another. */}
      <AreaAlerts key={areaKey ?? 'home'} areaKey={areaKey} onFirstAlert={setAlertId} />

      <SectionTitle>{t('m.safety.areaHeading')}</SectionTitle>
      {choosing ? (
        <>
          <Label size={13} color={colors.textMuted}>
            {t('m.safety.chooseAreaHint')}
          </Label>
          <AreaFields value={area} onChange={setArea} />
          <TextAction
            label={t('m.safety.useHomeArea')}
            onPress={() => {
              setArea(NO_AREA);
              setChoosing(false);
            }}
          />
        </>
      ) : (
        <TextAction label={t('m.safety.chooseArea')} onPress={() => setChoosing(true)} />
      )}
    </StepScreen>
  );
}

function AreaAlerts({ areaKey, onFirstAlert }: { areaKey: string | null; onFirstAlert: (id: string | undefined) => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const member = useMember();
  const home = useApiQuery(() => api().getSafetyHome(areaKey ?? undefined), [areaKey]);
  useReloadOnFocus(home.reload);
  const [saved, setSaved] = useState<SafetyHome | null>(null);
  const offline = home.data === undefined && !home.loading && noAnswer(home.error);
  const firstCurrent = home.data?.current[0]?.id;

  useEffect(() => {
    if (home.data) void saveAlerts(member.id, areaKey, home.data);
  }, [home.data, member.id, areaKey]);
  useEffect(() => onFirstAlert(firstCurrent), [firstCurrent, onFirstAlert]);
  useEffect(() => {
    if (!offline) return;
    let active = true;
    void readSavedAlerts(member.id, areaKey).then((copy) => active && setSaved(copy));
    return () => {
      active = false;
    };
  }, [offline, member.id, areaKey]);

  if (offline && saved) {
    return (
      <>
        <Panel tone="amber" icon="cloud-offline-outline">
          {`${t('m.safety.offlineTitle')}. ${t('m.safety.offlineSaved', { time: formatDateTime(saved.checkedAt, language) })}`}
        </Panel>
        <TextAction label={t('m.common.retry')} onPress={home.reload} />
        <SafetyBody data={saved} areaKey={areaKey} offline />
      </>
    );
  }
  return (
    <>
      {offline ? (
        <>
          <NotDispatchNotice />
          <EmergencyNumbers contacts={[...OFFLINE_EMERGENCY_CONTACTS]} lead={t('m.safety.emergencyLead')} />
        </>
      ) : null}
      <FeatureQueryView feature="safety" query={home}>
        {(data) => <SafetyBody data={data} areaKey={areaKey} offline={false} />}
      </FeatureQueryView>
      {home.data?.checkedAt ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.safety.checkedAt', { time: formatDateTime(home.data.checkedAt, language) })}
        </Label>
      ) : null}
    </>
  );
}

function SafetyBody({ data, areaKey, offline }: { data: SafetyHome; areaKey: string | null; offline: boolean }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const mostLocal = data.areaKeys.length ? data.areaKeys[data.areaKeys.length - 1] : null;
  const areaName = useAreaName(mostLocal);
  const [showNumbers, setShowNumbers] = useState(false);
  const [showShelters, setShowShelters] = useState(false);
  const [hero, ...others] = data.current;
  const firstShelter = data.shelters[0];

  const places: SettingRowProps[] = [
    {
      title: t('m.safety.sheltersHeading'),
      detail: firstShelter
        ? `${localized(firstShelter.nameEn, firstShelter.nameTa)} · ${localized(firstShelter.placeEn, firstShelter.placeTa)}`
        : t('m.safety.noShelters'),
      icon: 'location-outline',
      tile: { background: identityColors.amberPanel, color: identityColors.amberText },
      onPress: data.shelters.length > 0 ? () => setShowShelters((open) => !open) : undefined,
    },
    {
      title: t('m.safety.emergencyNumbers'),
      detail: `${data.emergencyContacts
        .slice(0, 3)
        .map((contact) => contact.number)
        .join(' · ')} · ${t('m.safety.worksOffline')}`,
      icon: 'call-outline',
      tile: { background: identityColors.infoPanel, color: identityColors.infoText },
      onPress: () => setShowNumbers((open) => !open),
    },
  ];

  return (
    <>
      {data.areaKeys.length === 0 ? (
        <Panel tone="info">{`${t('m.safety.noAreaTitle')}. ${t('m.safety.noAreaBody')}`}</Panel>
      ) : (
        <Label size={13} color={colors.textMuted}>
          {areaKey ? t('m.safety.showingChosen', { area: areaName ?? '' }) : t('m.safety.showingHome', { area: areaName ?? '' })}
        </Label>
      )}

      {hero ? (
        <AlertHero alert={hero} />
      ) : (
        <Card style={styles.none}>
          <Label size={15} weight={700}>
            {t('m.safety.currentHeading')}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {t('m.safety.noCurrent')}
          </Label>
        </Card>
      )}
      {others.map((alert) => (
        <AlertCard key={alert.id} alert={alert} />
      ))}
      <NotDispatchNotice />

      <SettingsCard rows={places} />
      {showShelters ? data.shelters.map((shelter) => <ShelterCard key={shelter.id} shelter={shelter} />) : null}
      {showNumbers ? <EmergencyNumbers contacts={data.emergencyContacts} lead={t('m.safety.emergencyLead')} /> : null}

      {!offline ? (
        <>
          <SectionTitle>{t('m.safety.earlier')}</SectionTitle>
          <SettingsCard
            rows={[
              {
                title: t('m.safety.pastAlerts'),
                detail: t('m.safety.historyIntro'),
                icon: 'time-outline',
                onPress: () => router.push({ pathname: '/alerts/history', params: areaKey ? { area: areaKey } : {} }),
              },
            ]}
          />
          <SettingsCard
            rows={[
              {
                title: t('m.safety.reliefHeading'),
                detail: data.reliefOfferLock
                  ? t(`m.safety.reliefLock_${data.reliefOfferLock}`)
                  : data.reliefOffer
                    ? t('m.safety.reliefOffered', { date: formatDate(data.reliefOffer.availableUntil, language) })
                    : t('m.safety.reliefIntro'),
                icon: 'people-outline',
                tile: { background: colors.successBackground, color: colors.success },
                onPress: data.reliefOfferLock ? undefined : () => router.push('/alerts/volunteer'),
              },
            ]}
          />
        </>
      ) : null}
    </>
  );
}

const styles = figmaStyles({ none: { paddingHorizontal: 14, paddingVertical: 14, gap: 6 } });
