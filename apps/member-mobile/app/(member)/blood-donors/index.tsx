import type { BloodDonor } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import {
  confirmAction,
  figmaStyles,
  formatDate,
  monoFontFamily,
  useApiAction,
  useApiQuery,
  useLanguage,
  useReloadOnFocus,
} from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { StepScreen } from '@/components/StepScreen';
import { useAreaName } from '@/features/area/useAreaName';
import { DropMark } from '@/features/bloodDonors/DropMark';
import { NoticeCard } from '@/features/bloodDonors/NoticeCard';
import { Card, Divider, Label, Panel, Pill, RedButton, TextAction } from '@/features/identity/parts';
import { SectionTitle } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/**
 * M37 Blood donor enrolment. Explicit opt-in with a self-declared blood group, a broad area, contact
 * preferences and availability; withdrawal deletes the donor data at once (FR-BLD-001, 007). Donors are
 * never listed or searchable; a hospital sees a donor's contact only after they accept a request
 * (FR-BLD-002, 005). Whether someone can give blood is for health professionals (OS-15).
 */
export default function BloodDonorsScreen() {
  const { t } = useTranslation();
  const home = useApiQuery(() => api().getMyBloodDonor());
  useReloadOnFocus(home.reload);
  const withdraw = useApiAction(async () => {
    await api().withdrawBloodDonor();
    home.reload();
  });

  const confirmWithdraw = () =>
    void confirmAction({
      title: t('m.bloodDonors.withdrawTitle'),
      message: t('m.bloodDonors.withdrawConfirm'),
      confirmLabel: t('m.bloodDonors.withdrawYes'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    }).then((yes) => yes && void withdraw.run());

  const donor = home.data?.donor;
  const footer = home.data ? (
    <RedButton
      label={donor ? t('m.bloodDonors.change') : t('m.bloodDonors.join')}
      icon={donor ? undefined : 'water-outline'}
      onPress={() => router.push('/blood-donors/enrol')}
    />
  ) : undefined;

  return (
    <StepScreen
      title={t('m.bloodDonors.title')}
      steps={0}
      current={0}
      panelTop={42}
      gap={16}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      footer={footer}
      onRefresh={home.reload}
      refreshing={home.loading && home.data !== undefined}>
      <FeatureQueryView feature="bloodDonors" query={home}>
        {(data) => (
          <>
            {data.donor ? (
              <DonorCard donor={data.donor} />
            ) : (
              <>
                <DropMark />
                <Label size={22} weight={700} align="center" header>
                  {t('m.bloodDonors.joinHeading')}
                </Label>
                <Label size={15} color={colors.textMuted} align="center">
                  {t('m.bloodDonors.joinIntro')}
                </Label>
              </>
            )}
            <Panel tone="info">{`${t('m.bloodDonors.medicalStatement')} ${t('m.bloodDonors.privacyBody')}`}</Panel>

            {data.donor ? (
              <>
                <SectionTitle>{t('m.bloodDonors.noticesHeading')}</SectionTitle>
                {data.notices.length === 0 ? (
                  <Label size={13} color={colors.textMuted}>
                    {t('m.bloodDonors.noNotices')}
                  </Label>
                ) : (
                  data.notices.map((notice) => <NoticeCard key={notice.requestId} notice={notice} />)
                )}
                {withdraw.error ? <Panel tone="amber">{errorMessage(t, withdraw.error, 'bloodDonors')}</Panel> : null}
                <TextAction
                  label={withdraw.busy ? t('m.common.sending') : t('m.bloodDonors.withdraw')}
                  align="center"
                  onPress={() => {
                    if (!withdraw.busy) confirmWithdraw();
                  }}
                />
              </>
            ) : null}
          </>
        )}
      </FeatureQueryView>
    </StepScreen>
  );
}

function DonorCard({ donor }: { donor: BloodDonor }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const area = useAreaName(donor.areaKey);
  const paused = donor.available && donor.pausedUntil && new Date(`${donor.pausedUntil}T23:59:59+05:30`) > new Date();
  const status = !donor.available
    ? t('m.bloodDonors.statusOff')
    : paused && donor.pausedUntil
      ? t('m.bloodDonors.statusPaused', { date: formatDate(donor.pausedUntil, language) })
      : t('m.bloodDonors.statusOn');
  const facts: [string, string, boolean?][] = [
    [t('m.bloodDonors.area'), area ?? donor.areaKey],
    [t('m.bloodDonors.contactName'), donor.contactName],
    [t('m.bloodDonors.contactPhone'), donor.contactPhone, true],
    [t('m.bloodDonors.contactWays'), donor.contactMethods.map((method) => t(`m.bloodDonors.method_${method}`)).join(', ')],
  ];
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View style={styles.group}>
          <Label size={22} weight={700} color={colors.primary}>
            {donor.bloodGroup}
          </Label>
        </View>
        <View style={styles.flex}>
          <Label size={15} weight={700} header>
            {t('m.bloodDonors.youAreDonor')}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {t('m.bloodDonors.consentedOn', { date: formatDate(donor.consentedAt, language) })}
          </Label>
        </View>
        <Pill tone={donor.available && !paused ? 'green' : 'grey'} tick={Boolean(donor.available && !paused)} label={status} />
      </View>
      {facts.map(([label, value, mono]) => (
        <Fragment key={label}>
          <Divider />
          <View style={styles.fact}>
            <Label size={13} color={colors.textMuted}>
              {label}
            </Label>
            <Label size={15} weight={700} style={mono ? styles.mono : undefined}>
              {value}
            </Label>
          </View>
        </Fragment>
      ))}
    </Card>
  );
}

const styles = figmaStyles({
  card: { paddingHorizontal: 12, paddingVertical: 12, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  group: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryContainer },
  flex: { flex: 1 },
  fact: { gap: 2 },
  mono: { fontFamily: monoFontFamily },
});
