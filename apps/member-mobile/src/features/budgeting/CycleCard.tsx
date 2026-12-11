import type { BudgetCycleSummary } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { useAreaName } from '@/features/area/useAreaName';
import { Label, Pill } from '@/features/identity/parts';
import { rupees } from '@/features/proposals/labels';

import { PHASE_PILL } from './labels';

/** One cycle in the budget list: phase pill and reference, title, budget and fund, area and voting dates; opens M24. */
export function CycleCard({ cycle }: { cycle: BudgetCycleSummary }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const areaName = useAreaName(cycle.areaKey);
  const title = localized(cycle.titleEn, cycle.titleTa);
  const phase = t(`m.budgeting.phase_${cycle.phase}`);
  const fund = `${rupees(cycle.budget, language)} · ${t(`m.budgeting.fund_${cycle.fundKind}`)}`;
  const dates = `${formatDate(cycle.votingOpensAt, language)} – ${formatDate(cycle.votingClosesAt, language)}`;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/budgeting/[id]', params: { id: cycle.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${phase}. ${fund}. ${dates}. ${areaName ?? ''}`}
      accessibilityHint={t('m.budgeting.opensCycle')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.top}>
        <Pill tone={PHASE_PILL[cycle.phase]} label={phase} />
        <View style={styles.flex} />
        <Label size={13} color={colors.textMuted}>
          {cycle.cycleRef}
        </Label>
      </View>
      <Label size={15} weight={700} color={identityColors.black}>
        {title}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {[fund, areaName, dates].filter(Boolean).join(' · ')}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  card: { gap: 10, paddingHorizontal: 18, paddingVertical: 18, borderRadius: 15, borderWidth: 1, borderColor: identityColors.chipEdge, backgroundColor: colors.card },
  top: { flexDirection: 'row', alignItems: 'center' },
});
