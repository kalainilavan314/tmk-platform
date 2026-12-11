import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment } from 'react';
import { View } from 'react-native';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, px } from '@my-people/mobile-ui';

import { Card, Label } from '@/features/identity/parts';

export type TimelineStep = { title: string; detail: string; done: boolean };

/**
 * P03 and M10's history: green ticks joined by a green line for what has happened, a gold dot for what
 * is waiting, each with its title in bold and its date or detail under it.
 */
export function TickTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <Card style={styles.card}>
      {steps.map((step, index) => (
        <Fragment key={`${step.title}-${index}`}>
          <View style={styles.step}>
            <View style={styles.rail} accessible={false}>
              <View style={[styles.tick, !step.done && styles.tickWait]}>
                {step.done ? <Ionicons name="checkmark" size={px(15)} color={colors.onPrimary} /> : null}
              </View>
              {index < steps.length - 1 ? <View style={styles.joint} /> : null}
            </View>
            <View style={styles.text}>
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

const styles = figmaStyles({
  card: { paddingHorizontal: 10, paddingVertical: 14, borderWidth: 0 },
  step: { flexDirection: 'row', gap: 10 },
  rail: { width: 24, alignItems: 'center' },
  tick: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.successText, marginTop: 6 },
  tickWait: { backgroundColor: identityColors.progressGold },
  joint: { flex: 1, width: 2, backgroundColor: colors.successText, minHeight: 14 },
  text: { flex: 1, paddingBottom: 14 },
});
