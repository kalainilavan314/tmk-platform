import type { Certificate, CertificateKind, MyCertificates } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { formatDate, useApiAction, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { Label, Panel } from '@/features/identity/parts';
import { SectionTitle, SettingsCard, type SettingRowProps } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

const HELD_TILE = { background: identityColors.amberPanel, color: identityColors.amberText };

/**
 * M34 My certificates (FR-RNW-004 to 006): the membership certificate while the membership is
 * Active, an event-participation certificate for each event whose attendance was recorded at
 * check-in, and a volunteer-service certificate listing completed assignments. Each opens as a
 * document with a verification QR, downloadable as a PDF; none shows an NIC or passport number.
 */
export default function CertificatesScreen() {
  const { t } = useTranslation();
  const mine = useApiQuery(() => api().getMyCertificates());
  useReloadOnFocus(mine.reload);
  return (
    <StepScreen
      title={t('m.renewal.certificatesTitle')}
      steps={0}
      current={0}
      panelTop={56}
      gap={16}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      onRefresh={mine.reload}
      refreshing={mine.loading && mine.data !== undefined}>
      <Label size={13} color={colors.textMuted}>
        {t('m.renewal.certificatesIntro')}
      </Label>
      <FeatureQueryView feature="renewal" query={mine}>
        {(data) => <CertificatesBody data={data} />}
      </FeatureQueryView>
    </StepScreen>
  );
}

function open(certificate: Certificate) {
  router.push({ pathname: '/renewal/certificate/[id]', params: { id: certificate.id } } as Href);
}

function CertificatesBody({ data }: { data: MyCertificates }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const request = useApiAction(async (kind: CertificateKind, eventId?: string) => {
    open(await api().requestCertificate(kind, eventId));
  });
  const ask = (kind: CertificateKind, eventId?: string) => () => {
    if (!request.busy) void request.run(kind, eventId);
  };

  const held: SettingRowProps[] = data.certificates.map((certificate) => ({
    title: t(`m.renewal.kind_${certificate.kind}`),
    detail:
      certificate.status === 'valid'
        ? t('m.renewal.heldLine', { ref: certificate.certificateRef, date: formatDate(certificate.issuedOn, language) })
        : `${certificate.certificateRef} · ${t(`m.renewal.status_${certificate.status}`)}`,
    icon: 'ribbon-outline',
    tile: certificate.status === 'valid' ? HELD_TILE : undefined,
    onPress: () => open(certificate),
  }));

  const available: SettingRowProps[] = [
    {
      title: t('m.renewal.membershipTitle'),
      detail: data.membershipProblems.length === 0 ? t('m.renewal.getMembership') : t('m.renewal.membershipUnavailable'),
      icon: 'id-card-outline',
      onPress: data.membershipProblems.length === 0 ? ask('membership') : undefined,
    },
    ...data.events.map(
      (event): SettingRowProps => ({
        title: localized(event.titleEn, event.titleTa),
        detail: `${formatDate(event.date, language)} · ${event.hasCertificate ? t('m.renewal.eventHasCertificate') : t('m.renewal.getEvent')}`,
        icon: 'calendar-outline',
        onPress: event.hasCertificate ? undefined : ask('event_participation', event.eventId),
      }),
    ),
    {
      title: t('m.renewal.volunteerTitle'),
      detail: data.completedAssignments > 0 ? t('m.renewal.volunteerCount', { count: data.completedAssignments }) : t('m.renewal.noVolunteer'),
      icon: 'hand-left-outline',
      onPress: data.completedAssignments > 0 ? ask('volunteer_service') : undefined,
    },
  ];

  return (
    <>
      <SectionTitle>{t('m.renewal.mineTitle')}</SectionTitle>
      {held.length === 0 ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.renewal.none')}
        </Label>
      ) : (
        <SettingsCard rows={held} />
      )}

      <SectionTitle>{t('m.renewal.getTitle')}</SectionTitle>
      {request.busy ? <Panel tone="grey">{t('m.common.sending')}</Panel> : null}
      {request.error ? <Panel tone="amber">{errorMessage(t, request.error, 'renewal')}</Panel> : null}
      <SettingsCard rows={available} />
      {data.events.length === 0 ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.renewal.noEvents')}
        </Label>
      ) : null}
    </>
  );
}
