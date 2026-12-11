import Ionicons from '@expo/vector-icons/Ionicons';
import type { IdentityReview, ProfileView } from '@my-people/api-client';
import { router, type Href } from 'expo-router';
import { Fragment } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, formatDateTime, px, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, PlainButton } from '@/features/identity/parts';
import { api } from '@/lib/api';

type Step = { title: string; detail: string; done: boolean };

/** P03's detail rows: grey label left, bold value right. */
function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Label size={15} color={colors.textMuted}>
        {label}
      </Label>
      <Label size={15} weight={700} align="right" style={styles.flex}>
        {value}
      </Label>
    </View>
  );
}

/** P03's dashed amber receipt panel: the green shield tile, the state in 22 px and the date and receipt line. */
function Head({ verified, title, detail }: { verified: boolean; title: string; detail: string }) {
  return (
    <View style={styles.head}>
      <View style={[styles.tile, verified ? styles.tileOk : styles.tileWait]} accessible={false}>
        <Ionicons name={verified ? 'shield-checkmark-outline' : 'time-outline'} size={px(28)} color={verified ? colors.successText : identityColors.amberText} />
      </View>
      <Label size={22} weight={700} align="center" header>
        {title}
      </Label>
      <Label size={13} color={colors.textMuted} align="center">
        {detail}
      </Label>
    </View>
  );
}

/** P03's review history: green ticks joined by a green line for decisions taken, a gold dot for what is waiting. */
function History({ steps }: { steps: Step[] }) {
  return (
    <Card style={styles.history}>
      {steps.map((step, index) => (
        <Fragment key={`${step.title}-${index}`}>
          <View style={styles.step}>
            <View style={styles.rail} accessible={false}>
              <View style={[styles.tick, !step.done && styles.tickWait]}>
                {step.done ? <Ionicons name="checkmark" size={px(15)} color={colors.onPrimary} /> : null}
              </View>
              {index < steps.length - 1 ? <View style={styles.joint} /> : null}
            </View>
            <View style={[styles.flex, styles.stepText]}>
              <Label size={15} weight={700}>
                {step.title}
              </Label>
              <Label size={13} color={colors.textMuted}>
                {step.detail}
              </Label>
            </View>
          </View>
        </Fragment>
      ))}
    </Card>
  );
}

/**
 * P03 Verification: the member's own identity review, its receipt, the document type and who decided, every
 * decision with its date, and "Question this record" (the appeal when the decision was "unable to verify",
 * otherwise Help and support). It never shows the ID number or the images (BR-021). A member verified before
 * online reviews has no review; the screen then shows the verified date from the profile and says so.
 */
export default function VerificationDetailsScreen() {
  const { t } = useTranslation();
  const review = useApiQuery(() => api().getMyIdentityReview());
  const profile = useApiQuery(() => api().getProfile());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));
  const appeal = review.data?.state === 'unable_to_verify';

  return (
    <StepScreen
      title={t('m.verify.detailsTitle')}
      steps={0}
      current={0}
      gap={17}
      panelTop={50}
      onBack={back}
      onRefresh={() => {
        review.reload();
        profile.reload();
      }}
      footer={
        review.data !== undefined ? (
          <View style={styles.footerButton}>
            <PlainButton
              label={t('m.verify.questionRecord')}
              color={colors.text}
              onPress={() => router.push((appeal ? '/verify/appeal' : '/support') as Href)}
            />
          </View>
        ) : undefined
      }>
      <QueryView query={review}>
        {(data: IdentityReview | null) => (data ? <ReviewDetails data={data} /> : <NoReview profile={profile.data} />)}
      </QueryView>
    </StepScreen>
  );
}

function ReviewDetails({ data }: { data: IdentityReview }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const verified = data.state === 'verified';
  const latest = data.history[data.history.length - 1];
  const steps: Step[] = [...data.history].reverse().map((item) => ({
    title: t(`m.verify.decision_${item.decision}`),
    detail: [formatDateTime(item.decidedAt, language), item.requestedItems.length ? t('m.verify.itemsToUpdate', { count: item.requestedItems.length }) : '']
      .filter(Boolean)
      .join(' · '),
    done: true,
  }));
  steps.push({ title: t('m.verify.submittedStep'), detail: formatDateTime(data.submittedAt, language), done: true });
  if (!data.decidedAt) steps.unshift({ title: t(`m.verify.status_${data.state}`), detail: t('m.verify.waitingStep'), done: false });

  return (
    <>
      <Head
        verified={verified}
        title={verified ? t('m.verify.identityVerified') : t(`m.verify.status_${data.state}`)}
        detail={t('m.verify.dateReceipt', { date: formatDate(data.decidedAt ?? data.submittedAt, language), ref: data.reviewRef })}
      />
      <Card style={styles.card}>
        <Line label={t('m.verify.document')} value={t(`m.verify.document_${data.route}`)} />
        {latest ? (
          <>
            <Divider />
            <Line label={t('m.verify.reviewedBy')} value={t('m.verify.byTier', { tier: latest.reviewerTier })} />
          </>
        ) : null}
      </Card>
      <Label size={15} weight={700} header>
        {t('m.verify.reviewHistory')}
      </Label>
      <History steps={steps} />
    </>
  );
}

function NoReview({ profile }: { profile: ProfileView | undefined }) {
  const { t } = useTranslation();
  const language = useLanguage();
  if (profile?.identityState === 'verified' && profile.verifiedAt) {
    return (
      <>
        <Head verified title={t('m.verify.identityVerified')} detail={formatDate(profile.verifiedAt, language)} />
        <Label size={13} color={colors.textMuted} align="center">
          {t('m.verify.noReviewRecord')}
        </Label>
      </>
    );
  }
  return (
    <Label size={15} color={colors.textMuted} align="center">
      {t('m.verify.noReview')}
    </Label>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  head: {
    alignItems: 'center',
    gap: 4,
    paddingTop: 18,
    paddingBottom: 20,
    paddingHorizontal: 16,
    borderRadius: 15,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: identityColors.receiptEdge,
    backgroundColor: identityColors.receiptPanel,
  },
  tile: { width: 70, height: 64, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  tileOk: { backgroundColor: colors.successBackground },
  tileWait: { backgroundColor: identityColors.amberPanel },
  card: { paddingHorizontal: 10, paddingVertical: 14, gap: 13 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  history: { paddingHorizontal: 10, paddingVertical: 14, borderWidth: 0 },
  step: { flexDirection: 'row', gap: 10 },
  rail: { width: 24, alignItems: 'center' },
  tick: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.successText, marginTop: 6 },
  tickWait: { backgroundColor: identityColors.progressGold },
  joint: { flex: 1, width: 2, backgroundColor: colors.successText, minHeight: 14 },
  stepText: { paddingBottom: 14 },
  footerButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, overflow: 'hidden' },
});
