import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDateTime, monoFontFamily, useApiAction, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { RedHeader } from '@/components/RedHeader';
import { useAreaName } from '@/features/area/useAreaName';
import { ANSWER_PILL, NOTICE_STATE_PILL, URGENCY_PILL } from '@/features/bloodDonors/labels';
import { Card, Divider, Label, Panel, Pill, PlainButton, RedButton, TickRow } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/**
 * M38 Donation request response: a private notice that a hospital or the blood transfusion service needs
 * the donor's blood group in their area. Accepting with consent passes the donor's name, phone and contact
 * ways to that partner, and nothing else; declining or not answering shares nothing (FR-BLD-005). The
 * hospital's staff decide whether the donor can give (OS-15).
 */
export default function BloodRequestScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const notice = useApiQuery(() => api().getBloodNotice(id), [id]);
  const area = useAreaName(notice.data?.areaKey ?? null);
  const [consent, setConsent] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  const answer = useApiAction(async (accept: boolean) => {
    await api().answerBloodNotice(id, accept, accept && consent);
    notice.reload();
  });
  const back = () => (router.canGoBack() ? router.back() : router.replace('/blood-donors'));
  const data = notice.data;
  const open = data?.state === 'open' && data.answer === 'notified';

  const footer = open ? (
    <View style={styles.footerStack}>
      <RedButton
        label={t('m.bloodDonors.accept')}
        icon="checkmark"
        busy={answer.busy}
        busyLabel={t('m.common.sending')}
        onPress={() => {
          if (!consent) {
            setConsentMissing(true);
            return;
          }
          void answer.run(true);
        }}
      />
      <View style={styles.pair}>
        <View style={styles.flex}>
          <PlainButton
            label={t('m.bloodDonors.decline')}
            color={colors.text}
            onPress={() => {
              if (!answer.busy) void answer.run(false);
            }}
          />
        </View>
        <View style={styles.flex}>
          <PlainButton label={t('m.bloodDonors.pauseRequests')} color={colors.text} onPress={() => router.push('/blood-donors/enrol')} />
        </View>
      </View>
    </View>
  ) : null;

  return (
    <View style={styles.page}>
      <RedHeader
        title={data ? data.bloodGroup : t('m.bloodDonors.requestTitle')}
        subtitle={data ? t('m.bloodDonors.neededAt', { partner: data.partnerName }) : undefined}
        onBack={back}
      />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={notice.loading && data !== undefined} onRefresh={notice.reload} />}>
        <FeatureQueryView feature="bloodDonors" query={notice}>
          {(found) => {
            const facts: [string, string, boolean?][] = [
              [t('m.bloodDonors.neededByLabel'), formatDateTime(found.neededBy, language)],
              [t('m.bloodDonors.area'), area ?? found.areaKey],
              [t('m.bloodDonors.partnerKind'), t(`m.bloodDonors.kind_${found.partnerKind}`)],
              [t('m.bloodDonors.reference'), found.requestRef, true],
            ];
            return (
              <>
                <View style={styles.tags}>
                  <Pill tone={URGENCY_PILL[found.urgency]} label={t(`m.bloodDonors.urgency_${found.urgency}`)} />
                  <Pill tone={NOTICE_STATE_PILL[found.state]} label={t(`m.bloodDonors.noticeState_${found.state}`)} />
                </View>
                <Card style={styles.facts}>
                  {facts.map(([label, value, mono], index) => (
                    <Fragment key={label}>
                      {index > 0 ? <Divider /> : null}
                      <View style={styles.fact}>
                        <Label size={15} color={colors.textMuted}>
                          {label}
                        </Label>
                        <Label size={15} weight={700} align="right" style={[styles.factValue, mono ? styles.mono : null]}>
                          {value}
                        </Label>
                      </View>
                    </Fragment>
                  ))}
                </Card>

                {found.answer !== 'notified' ? (
                  <Card style={styles.answered}>
                    <Pill tone={ANSWER_PILL[found.answer]} tick={found.answer === 'accepted'} label={t(`m.bloodDonors.answer_${found.answer}`)} />
                    <Label size={15} color={colors.textSecondary}>
                      {found.answer === 'accepted'
                        ? t('m.bloodDonors.acceptedBody', { partner: found.partnerName })
                        : t('m.bloodDonors.declinedBody')}
                    </Label>
                    {found.answeredAt ? (
                      <Label size={13} color={colors.textMuted}>
                        {t('m.bloodDonors.answeredOn', { time: formatDateTime(found.answeredAt, language) })}
                      </Label>
                    ) : null}
                  </Card>
                ) : found.state !== 'open' ? (
                  <Panel tone="grey">{`${t('m.bloodDonors.closedTitle')}. ${t('m.bloodDonors.closedBody')}`}</Panel>
                ) : (
                  <>
                    <Label size={13} color={colors.textMuted}>
                      {t('m.bloodDonors.answerIntro')}
                    </Label>
                    <TickRow
                      checked={consent}
                      onChange={(on) => {
                        setConsent(on);
                        setConsentMissing(false);
                      }}
                      label={t('m.bloodDonors.shareConsent', { partner: found.partnerName })}
                    />
                    {consentMissing ? (
                      <Label size={13} weight={500} color={colors.error}>
                        {t('m.bloodDonors.shareConsentError')}
                      </Label>
                    ) : null}
                    {answer.error ? <Panel tone="amber">{errorMessage(t, answer.error, 'bloodDonors')}</Panel> : null}
                  </>
                )}
                <Panel tone="amber">{t('m.bloodDonors.donationFree')}</Panel>
                <Panel tone="info">{t('m.bloodDonors.medicalStatement')}</Panel>
                {open ? (
                  <Label size={13} color={colors.textMuted}>
                    {t('m.bloodDonors.noAnswerShares')}
                  </Label>
                ) : null}
              </>
            );
          }}
        </FeatureQueryView>
      </ScrollView>
      {footer ? (
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          {footer}
        </SafeAreaView>
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  flex: { flex: 1 },
  body: { paddingHorizontal: 29, paddingTop: 48, paddingBottom: 40, gap: 16 },
  footer: { backgroundColor: colors.card, paddingHorizontal: 29, paddingTop: 34, paddingBottom: 30, borderTopWidth: 1, borderTopColor: colors.border },
  footerStack: { gap: 14 },
  pair: { flexDirection: 'row', gap: 26 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  facts: { paddingHorizontal: 10, paddingVertical: 4 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  factValue: { flex: 1 },
  mono: { fontFamily: monoFontFamily },
  answered: { paddingHorizontal: 14, paddingVertical: 14, gap: 8, alignItems: 'flex-start' },
});
