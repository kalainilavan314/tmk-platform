import Ionicons from '@expo/vector-icons/Ionicons';
import type { BudgetCycle, BudgetReceipt } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { confirmAction, figmaStyles, formatDate, px, useApiAction, useApiQuery, useLanguage, useLocalized, useMember } from '@my-people/mobile-ui';

import { FeatureQueryView } from '@/components/FeatureQueryView';
import { ReceiptCard } from '@/components/ReceiptCard';
import { StepScreen } from '@/components/StepScreen';
import { saveReceipt } from '@/features/budgeting/receiptStore';
import { Label, Panel, Pill, PlainButton, RedButton } from '@/features/identity/parts';
import { rupees } from '@/features/proposals/labels';
import { copyText } from '@/features/referrals/copyOrShare';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/**
 * M26 My ballot. Online only. The bars under the header fill as projects are chosen, up to the
 * cycle's limit. Eligibility is checked again by the server when the ballot is sent (FR-PBG-003); a
 * member votes once per cycle (FR-PBG-004). The receipt code is shown once, after the server has
 * committed the ballot, and confirms it was counted without revealing the choice (FR-PBG-005).
 */
export default function BallotScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const cycle = useApiQuery(() => api().getBudgetCycle(id), [id]);
  const [receipt, setReceipt] = useState<BudgetReceipt | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/budgeting/[id]', params: { id } }));
  const data = cycle.data;
  const max = data?.rules.maxChoices ?? 0;
  const open = Boolean(data && data.canVote && data.phase === 'voting' && !data.participatedOn);

  return (
    <BallotFrame
      cycle={data}
      receipt={receipt}
      chosen={chosen}
      max={max}
      onBack={back}
      footer={!receipt && data && open ? <SendBallot cycle={data} chosen={chosen} onCast={setReceipt} /> : undefined}>
      {receipt ? (
        <Received receipt={receipt} onBack={back} />
      ) : (
        <FeatureQueryView feature="budgeting" query={cycle}>
          {(found) => (open ? <Choices cycle={found} chosen={chosen} onChange={setChosen} /> : <Closed cycle={found} />)}
        </FeatureQueryView>
      )}
      {!receipt ? <Panel tone="info" icon="lock-closed-outline">{`${t('m.budgeting.storedApart')}\n${t('m.budgeting.onlineOnly')}`}</Panel> : null}
    </BallotFrame>
  );
}

type FrameProps = {
  cycle: BudgetCycle | undefined;
  receipt: BudgetReceipt | null;
  chosen: string[];
  max: number;
  onBack: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
};

/** The white header with "Choose up to N projects", the Private pill and one bar per choice. */
function BallotFrame({ cycle, receipt, chosen, max, onBack, footer, children }: FrameProps) {
  const { t } = useTranslation();
  return (
    <StepScreen
      title={t('m.budgeting.myBallot')}
      subtitle={cycle ? t('m.budgeting.chooseUpTo', { count: max }) : undefined}
      steps={receipt ? 0 : max}
      current={chosen.length}
      panelTop={36}
      gap={11}
      onBack={onBack}
      action={<Pill tone="green" label={t('m.budgeting.private')} />}
      footer={footer}>
      {children}
    </StepScreen>
  );
}

function Choices({ cycle, chosen, onChange }: { cycle: BudgetCycle; chosen: string[]; onChange: (next: string[]) => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const max = cycle.rules.maxChoices;
  const full = chosen.length >= max;
  const toggle = (projectId: string) => onChange(chosen.includes(projectId) ? chosen.filter((item) => item !== projectId) : [...chosen, projectId]);
  return (
    <>
      <Label size={14} color={colors.textMuted}>
        {localized(cycle.titleEn, cycle.titleTa)}
      </Label>
      {cycle.projects.map((project) => {
        const checked = chosen.includes(project.id);
        const blocked = !checked && full;
        const title = localized(project.titleEn, project.titleTa);
        const detail = blocked ? t('m.budgeting.removeToChoose') : rupees(project.estimatedCost, language);
        return (
          <View key={project.id} style={[styles.choice, checked && styles.choiceOn]}>
            <Pressable
              onPress={() => (blocked ? undefined : toggle(project.id))}
              accessibilityRole="checkbox"
              accessibilityState={{ checked, disabled: blocked }}
              aria-checked={checked}
              accessibilityLabel={`${title}. ${detail}`}
              style={styles.choiceMain}>
              <View style={[styles.box, checked && styles.boxOn]}>
                {checked ? <Ionicons name="checkmark" size={px(14)} color={colors.onPrimary} accessible={false} /> : null}
              </View>
              <View style={styles.flex}>
                <Label size={15} weight={700} color={identityColors.black}>
                  {title}
                </Label>
                <Label size={13} color={colors.textMuted}>
                  {detail}
                </Label>
              </View>
            </Pressable>
            <Pressable
              onPress={() => router.push({ pathname: '/budgeting/projects/[id]', params: { id: project.id } })}
              accessibilityRole="button"
              accessibilityLabel={t('m.budgeting.opensProject')}
              hitSlop={8}
              style={styles.info}>
              <Ionicons name="information-circle-outline" size={px(22)} color={colors.textSecondary} />
            </Pressable>
          </View>
        );
      })}
      <Label size={13} weight={600} color={identityColors.sectionLabel}>
        {t('m.budgeting.chosen', { count: chosen.length, max })}
      </Label>
    </>
  );
}

function SendBallot({ cycle, chosen, onCast }: { cycle: BudgetCycle; chosen: string[]; onCast: (receipt: BudgetReceipt) => void }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const member = useMember();
  const titles = new Map(cycle.projects.map((project) => [project.id, localized(project.titleEn, project.titleTa)]));
  const send = useApiAction(async () => {
    const yes = await confirmAction({
      title: t('m.budgeting.confirmTitle'),
      message: t('m.budgeting.confirmBody', { list: chosen.map((projectId) => titles.get(projectId)).join(', ') }),
      confirmLabel: t('m.budgeting.confirm'),
      cancelLabel: t('m.common.cancel'),
    });
    if (!yes) return;
    const receipt = await api().castBudgetBallot(cycle.id, chosen);
    await saveReceipt(member.id, cycle.id, receipt.receiptCode);
    onCast(receipt);
  });
  return (
    <View style={styles.send}>
      {send.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, send.error, 'budgeting')}
        </Label>
      ) : null}
      <RedButton
        label={t('m.budgeting.sendBallot')}
        icon="checkmark-circle-outline"
        busy={send.busy}
        busyLabel={t('m.common.saving')}
        disabled={chosen.length === 0}
        onPress={() => void send.run()}
      />
    </View>
  );
}

/** Already voted, not eligible, or voting is not open. */
function Closed({ cycle }: { cycle: BudgetCycle }) {
  const { t } = useTranslation();
  const language = useLanguage();
  if (cycle.participatedOn) {
    return <Panel tone="info" icon="checkmark-circle-outline">{`${t('m.budgeting.tookPartTitle')}\n${t('m.budgeting.tookPartBody', { date: formatDate(cycle.participatedOn, language) })}`}</Panel>;
  }
  return <Panel tone="amber">{`${t('m.budgeting.ineligibleTitle')}\n${t(`m.budgeting.refusals.${cycle.ineligibleReason ?? 'voting_not_open'}`)}`}</Panel>;
}

function Received({ receipt, onBack }: { receipt: BudgetReceipt; onBack: () => void }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <ReceiptCard title={t('m.budgeting.receiptTitle')} referenceLabel={t('m.budgeting.receiptLabel')} reference={receipt.receiptCode} body={t('m.budgeting.receiptBody')}>
      <PlainButton label={copied ? t('m.budgeting.copied') : t('m.budgeting.copy')} icon="copy-outline" onPress={() => void copyText(receipt.receiptCode).then(setCopied)} />
      <PlainButton label={t('m.budgeting.backToCycle')} icon="chevron-back" onPress={onBack} />
    </ReceiptCard>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  choice: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: colors.card, backgroundColor: colors.card },
  choiceOn: { borderColor: colors.primary },
  choiceMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12 },
  box: { width: 21, height: 21, borderRadius: 4, borderWidth: 2, borderColor: identityColors.black, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  info: { paddingHorizontal: 12, paddingVertical: 12 },
  send: { gap: 8 },
});
