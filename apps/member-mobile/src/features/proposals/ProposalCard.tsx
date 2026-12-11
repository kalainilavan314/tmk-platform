import type { ProposalSummary } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useLanguage } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';

import { STAGE_STEP } from './labels';
import { StageTag } from './StageTag';

/**
 * One development proposal in M15: the stage pill and reference, the title, five bars for how far it
 * has come, and its category; it opens M17. Figma's supporter count is not shown: proposals have none.
 */
export function ProposalCard({ proposal }: { proposal: ProposalSummary }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const category = t(`m.proposals.category_${proposal.category}`);
  const stage = t(`m.profile.activityState_proposal_${proposal.stage}`);
  const updated = t('m.proposals.updatedOn', { date: formatDate(proposal.updatedAt, language) });
  const reached = STAGE_STEP[proposal.stage];
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/ideas/proposals/[id]', params: { id: proposal.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${proposal.title}. ${category}. ${stage}. ${proposal.proposalRef}. ${updated}`}
      accessibilityHint={t('m.proposals.opensProposal')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.top}>
        <StageTag stage={proposal.stage} />
        <View style={styles.flex} />
        <Label size={13} color={colors.textMuted}>
          {proposal.proposalRef}
        </Label>
      </View>
      <Label size={15} weight={700} color={identityColors.black}>
        {proposal.title}
      </Label>
      <View style={styles.bars} accessible={false}>
        {[1, 2, 3, 4, 5].map((step) => (
          <View key={step} style={[styles.bar, step <= reached && styles.barOn]} />
        ))}
      </View>
      <Label size={13} color={colors.textMuted}>
        {[category, proposal.mine ? t('m.proposals.yourProposal') : null, updated].filter(Boolean).join(' · ')}
      </Label>
    </Pressable>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  card: {
    gap: 10,
    paddingHorizontal: 17,
    paddingTop: 14,
    paddingBottom: 14,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.chipEdge,
    backgroundColor: colors.card,
  },
  top: { flexDirection: 'row', alignItems: 'center' },
  bars: { flexDirection: 'row', gap: 9, marginVertical: 4 },
  bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: identityColors.captionGrey },
  barOn: { backgroundColor: colors.primary },
});
