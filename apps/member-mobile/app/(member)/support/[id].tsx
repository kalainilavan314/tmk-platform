import type { MySupportRequest } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { ReceiptCard } from '@/components/ReceiptCard';
import { StepScreen } from '@/components/StepScreen';
import { TickTimeline, type TimelineStep } from '@/components/TickTimeline';
import { Card, Divider, Label, Pill, RedButton } from '@/features/identity/parts';
import { SectionTitle } from '@/features/profile/parts';
import { CASE_PILL } from '@/features/support/labels';
import { QuickExit } from '@/features/support/QuickExit';
import { Referrals } from '@/features/support/Referrals';
import { api } from '@/lib/api';

/** How far along the five stages a case is, by its state. */
const REACHED: Record<MySupportRequest['state'], number> = { screening: 1, assessment: 2, decided: 4, closed: 5, withdrawn: 1 };

/**
 * M13 My case: its reference, where it stands as Figma's five stages, each decision with its reason, the
 * help delivered, the partner referrals the applicant agrees to or refuses, and complaints or appeals
 * (M14). The reference reveals nothing about the person, place or kind of help. Figma's caseworker
 * name, messages, documents and "Withdraw request" are not shown: the case has none of them for members.
 */
export default function SupportRequestStatusScreen() {
  const { t } = useTranslation();
  const { id, receipt } = useLocalSearchParams<{ id: string; receipt?: string }>();
  const request = useApiQuery(() => api().getMySupportRequest(id), [id]);
  useReloadOnFocus(request.reload);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/support/cases'));
  const data = request.data;
  const appealed = new Set(data?.appeals.map((appeal) => appeal.decisionId) ?? []);
  const canAppeal = (data?.decisions ?? []).some((decision) => !appealed.has(decision.id));

  return (
    <StepScreen
      title={t('m.support.myCase')}
      subtitle={data ? `${t('m.support.confidential')} · ${data.caseRef}` : t('m.support.confidential')}
      steps={0}
      current={0}
      panelTop={45}
      gap={16}
      onBack={back}
      action={<QuickExit />}
      onRefresh={request.reload}
      refreshing={request.loading && data !== undefined}
      footer={
        canAppeal && data ? (
          <RedButton label={t('m.support.appealTitle')} icon="flag-outline" onPress={() => router.push({ pathname: '/support/appeal', params: { id: data.id } })} />
        ) : undefined
      }>
      <FeatureQueryView feature="support" query={request}>
        {(found) => <CaseBody request={found} receipt={receipt === '1'} reload={request.reload} />}
      </FeatureQueryView>
    </StepScreen>
  );
}

function CaseBody({ request, receipt, reload }: { request: MySupportRequest; receipt: boolean; reload: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const reached = REACHED[request.state];
  const firstDecision = request.decisions[0];
  const stage = (index: number, title: string, detail?: string): TimelineStep => {
    if (index < reached) return { title, detail, done: true };
    if (index === reached && request.state !== 'withdrawn') return { title, detail, done: false, mark: 'current' };
    return { title, done: false, mark: 'upcoming' };
  };
  const steps = [
    stage(0, t('m.support.stageReceived'), formatDate(request.createdAt, language)),
    stage(1, t('m.support.stageScreened')),
    stage(2, t('m.support.stageAssessment'), request.state === 'assessment' ? t('m.support.stateHelp_assessment') : undefined),
    stage(3, t('m.support.stageDecision'), firstDecision ? formatDate(firstDecision.decidedAt, language) : undefined),
    stage(4, t('m.support.stageClose')),
  ];

  return (
    <>
      {receipt ? (
        <ReceiptCard
          title={t('m.support.receiptTitle')}
          referenceLabel={t('m.support.reference')}
          reference={request.caseRef}
          body={request.emergency ? t('m.support.receiptEmergency') : t('m.support.receiptBody')}
        />
      ) : null}

      <View style={styles.head}>
        <View style={styles.flex}>
          <Label size={15} weight={700} color={identityColors.sectionLabel} header>
            {t(`m.support.category_${request.category}`)}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {t(`m.support.stateHelp_${request.state}`)}
          </Label>
        </View>
        <Pill tone={CASE_PILL[request.state]} label={t(`m.support.state_${request.state}`)} />
      </View>

      <TickTimeline steps={steps} />

      {/* A proposal waits for this person's answer, so it comes before the record. */}
      {request.referrals.length > 0 ? <Referrals caseId={request.id} referrals={request.referrals} onAnswered={reload} /> : null}

      {request.decisions.length > 0 ? (
        <>
          <SectionTitle>{t('m.support.decisions')}</SectionTitle>
          <Card style={styles.card}>
            {request.decisions.map((decision, index) => (
              <Fragment key={decision.id}>
                {index > 0 ? <Divider /> : null}
                <Entry
                  title={t(`m.support.outcome_${decision.outcome}`)}
                  date={formatDate(decision.decidedAt, language)}
                  lines={[
                    [t('m.support.programme'), decision.programmeNameEn],
                    [t('m.support.reason'), localized(decision.reasonEn, decision.reasonTa)],
                  ]}
                  note={decision.replacesId ? t('m.support.replacesEarlier') : undefined}
                />
              </Fragment>
            ))}
          </Card>
        </>
      ) : null}

      {request.deliveries.length > 0 ? (
        <>
          <SectionTitle>{t('m.support.delivered')}</SectionTitle>
          <Card style={styles.card}>
            {request.deliveries.map((delivery, index) => (
              <Fragment key={`${delivery.deliveredOn}-${index}`}>
                {index > 0 ? <Divider /> : null}
                <Entry
                  title={`${delivery.kind}: ${delivery.amount}`}
                  date={formatDate(delivery.deliveredOn, language)}
                  lines={[
                    [t('m.support.provider'), delivery.provider],
                    [t('m.support.evidence'), delivery.evidence],
                  ]}
                />
              </Fragment>
            ))}
          </Card>
        </>
      ) : null}

      {request.appeals.length > 0 ? (
        <>
          <SectionTitle>{t('m.support.appeals')}</SectionTitle>
          <Card style={styles.card}>
            {request.appeals.map((appeal, index) => (
              <Fragment key={appeal.id}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.entry}>
                  <View style={styles.entryHead}>
                    <Label size={15} weight={700} style={styles.flex}>
                      {t(`m.support.kind_${appeal.kind}`)}
                    </Label>
                    <Pill tone={appeal.state === 'open' ? 'amber' : appeal.state === 'changed' ? 'green' : 'grey'} label={t(`m.support.appealState_${appeal.state}`)} />
                  </View>
                  <Label size={13} color={colors.textMuted}>
                    {appeal.body}
                  </Label>
                  {appeal.state === 'open' ? (
                    <Label size={13} color={colors.textMuted}>
                      {t('m.support.appealDue', { date: formatDate(appeal.dueAt, language) })}
                    </Label>
                  ) : null}
                  {appeal.reason ? <Line label={t('m.support.reason')} value={appeal.reason} /> : null}
                </View>
              </Fragment>
            ))}
          </Card>
        </>
      ) : null}
    </>
  );
}

function Entry({ title, date, lines, note }: { title: string; date: string; lines: [string, string | null | undefined][]; note?: string }) {
  return (
    <View style={styles.entry}>
      <View style={styles.entryHead}>
        <Label size={15} weight={700} style={styles.flex}>
          {title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {date}
        </Label>
      </View>
      {lines.map(([label, value]) => (value ? <Line key={label} label={label} value={value} /> : null))}
      {note ? (
        <Label size={13} color={colors.textMuted}>
          {note}
        </Label>
      ) : null}
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Label size={13} color={colors.textMuted}>
        {label}
      </Label>
      <Label size={13} weight={700} color={identityColors.black} align="right" style={styles.flex}>
        {value}
      </Label>
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 89,
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.receiptEdge,
    backgroundColor: colors.warningBackground,
  },
  card: { paddingHorizontal: 10, paddingVertical: 12, gap: 12 },
  entry: { gap: 4 },
  entryHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  line: { flexDirection: 'row', gap: 12 },
});
