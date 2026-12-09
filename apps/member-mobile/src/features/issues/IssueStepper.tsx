import Ionicons from '@expo/vector-icons/Ionicons';
import type { IssueStatus, IssueStep } from '@my-people/api-client';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { formatDayMonth, useLanguage, figmaStyles, px } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

import { MEMBER_STAGES } from './labels';

type Props = {
  steps: IssueStep[];
  /** The stage the issue is at now, 1 to 4. */
  stage: number;
  status: IssueStatus;
  /** H06 names the steps for neighbours (Received, Reviewed, In progress, Resolved); H09 for the reporter. */
  variant: 'public' | 'mine';
};

type State = 'done' | 'current' | 'stopped' | 'waiting';

// The stages whose short note the server names (IssueStep.note); any other stays without a note.
const NOTED = new Set(['returned', 'ds', 'district', 'regional', 'executive', 'implementation', 'resolved', 'declined', 'withdrawn']);

/**
 * Figma's progress card (H06, H09): four steps on a rail of green ticks, a red ring at the current
 * step and grey rings after it. Each step shows the day it was reached and a short note on the stage
 * behind it ("12 Nov · checked by the field team"), or "Not yet"; on H09 the last step says the
 * reporter can confirm or reopen. A declined or withdrawn report stops with a red cross.
 */
export function IssueStepper({ steps, stage, status, variant }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const finished = status === 'resolved' || status === 'declined' || status === 'withdrawn';
  const stateOf = (number: number): State => {
    if (number === stage && (status === 'declined' || status === 'withdrawn')) return 'stopped';
    if (number < stage || (number === stage && finished)) return 'done';
    return number === stage ? 'current' : 'waiting';
  };

  return (
    <View style={styles.card} accessibilityRole="list">
      {MEMBER_STAGES.map((number, index) => {
        const state = stateOf(number);
        const step = steps.find((item) => item.stage === number);
        const name = t(`m.issues.step_${variant}_${number}`);
        const note = step?.note && NOTED.has(step.note) ? t(`m.issues.stepNote_${step.note}`) : null;
        const waiting =
          variant === 'mine' && number === MEMBER_STAGES.length ? t('m.issues.stepMineLast') : t('m.issues.stageNotYet');
        const detail =
          state === 'waiting'
            ? waiting
            : [step?.reachedAt ? formatDayMonth(step.reachedAt, language) : null, note].filter(Boolean).join(' · ');
        const lineBelow = state === 'done';
        const last = index === MEMBER_STAGES.length - 1;
        return (
          <View
            key={number}
            accessible
            accessibilityLabel={[
              t('m.issues.stageOf', { number, stage: name }),
              detail,
              state === 'done' ? t('m.issues.stageDone') : null,
              state === 'current' ? t('m.issues.stageCurrent') : null,
            ]
              .filter(Boolean)
              .join('. ')}
            style={styles.row}>
            <View style={styles.rail}>
              <Dot state={state} />
              <View style={[styles.line, last && styles.hidden, lineBelow && styles.lineDone]} />
            </View>
            <View style={[styles.text, !last && styles.textSpaced]}>
              <Label size={15} weight={700} color={colors.text} style={language === 'ta' ? undefined : styles.name}>
                {name}
              </Label>
              {detail ? (
                <Label size={13} color={colors.textMuted} style={language === 'ta' ? undefined : styles.note}>
                  {detail}
                </Label>
              ) : null}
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
        <Ionicons name={state === 'done' ? 'checkmark' : 'close'} size={px(15)} color={colors.onPrimary} />
      </View>
    );
  }
  return <View style={[styles.dot, state === 'current' ? styles.dotCurrent : styles.dotWaiting]} />;
}

const DOT = 24;

const styles = figmaStyles({
  card: { padding: 10, borderRadius: 15, backgroundColor: colors.card },
  row: { flexDirection: 'row', gap: 9 },
  rail: { width: 25, alignItems: 'center' },
  // The dot sits level with the step's name (Figma's rail); the line runs on to the next row's dot.
  line: { flex: 1, width: 2, backgroundColor: colors.border },
  lineDone: { backgroundColor: colors.successText },
  hidden: { opacity: 0 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.successText },
  dotStopped: { backgroundColor: colors.primary },
  dotCurrent: { borderWidth: 4, borderColor: colors.primary, backgroundColor: colors.card },
  dotWaiting: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  // Figma 61:1666: steps 14 apart, the name and note at Anek's own line height (English only:
  // Tamil letters need the usual taller lines).
  text: { flex: 1 },
  textSpaced: { paddingBottom: 14 },
  name: { lineHeight: 19 },
  note: { lineHeight: 17 },
});
