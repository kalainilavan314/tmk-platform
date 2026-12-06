import Ionicons from '@expo/vector-icons/Ionicons';
import type { IssueStatus, IssueStep } from '@my-people/api-client';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { formatDate, useLanguage } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

import { MEMBER_STAGES } from './labels';

type Props = {
  steps: IssueStep[];
  /** The stage the issue is at now, 1 to 4. */
  stage: number;
  status: IssueStatus;
};

type State = 'done' | 'current' | 'stopped' | 'waiting';

/**
 * Figma H06's progress card: the four stages a member sees (Reported, Verified, Decision, Action and
 * closure) on a rail of green ticks, a red ring at the current stage and grey rings after it, each
 * with the date it was reached or "Not yet". The same stepper serves H06 and H09 (OD-13).
 */
export function IssueStepper({ steps, stage, status }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const finished = status === 'resolved' || status === 'declined';
  const stateOf = (number: number): State => {
    // A declined issue stops at its decision; that stage gets a red cross, not a tick.
    if (number === stage && status === 'declined') return 'stopped';
    if (number < stage || (number === stage && finished)) return 'done';
    return number === stage ? 'current' : 'waiting';
  };

  return (
    <View style={styles.card} accessibilityRole="list">
      {MEMBER_STAGES.map((number, index) => {
        const state = stateOf(number);
        const reachedAt = steps.find((step) => step.stage === number)?.reachedAt ?? null;
        const name = t(`m.issues.stage_${number}`);
        const date = reachedAt ? formatDate(reachedAt, language) : null;
        const detail = [
          date ?? t('m.issues.stageNotYet'),
          state === 'current' ? t('m.issues.stageCurrent') : null,
          state === 'stopped' ? t('m.issues.status_declined') : null,
        ]
          .filter(Boolean)
          .join(' · ');
        const lineAbove = index > 0 && stateOf(MEMBER_STAGES[index - 1]) === 'done';
        const lineBelow = state === 'done';
        return (
          <View
            key={number}
            accessible
            accessibilityLabel={[t('m.issues.stageOf', { number, stage: name }), detail, state === 'done' ? t('m.issues.stageDone') : null]
              .filter(Boolean)
              .join('. ')}
            style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.line, index === 0 && styles.hidden, lineAbove && styles.lineDone]} />
              <Dot state={state} />
              <View style={[styles.line, index === MEMBER_STAGES.length - 1 && styles.hidden, lineBelow && styles.lineDone]} />
            </View>
            <View style={styles.text}>
              <Label size={15} weight={700} color={colors.text}>
                {name}
              </Label>
              <Label size={13} color={colors.textMuted}>
                {detail}
              </Label>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Dot({ state }: { state: State }) {
  if (state === 'done' || state === 'stopped') {
    return (
      <View style={[styles.dot, state === 'done' ? styles.dotDone : styles.dotStopped]}>
        <Ionicons name={state === 'done' ? 'checkmark' : 'close'} size={15} color={colors.onPrimary} />
      </View>
    );
  }
  return <View style={[styles.dot, state === 'current' ? styles.dotCurrent : styles.dotWaiting]} />;
}

const DOT = 24;

const styles = StyleSheet.create({
  card: { padding: 10, borderRadius: 15, backgroundColor: colors.card },
  row: { flexDirection: 'row', gap: 9 },
  rail: { width: 25, alignItems: 'center' },
  // Each row's rail runs its full height, so the lines meet across the 14 px between stages.
  line: { flex: 1, width: 2, backgroundColor: colors.border },
  lineDone: { backgroundColor: colors.successText },
  hidden: { opacity: 0 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.successText },
  dotStopped: { backgroundColor: colors.primary },
  dotCurrent: { borderWidth: 4, borderColor: colors.primary, backgroundColor: colors.card },
  dotWaiting: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  text: { flex: 1, paddingVertical: 7 },
});
