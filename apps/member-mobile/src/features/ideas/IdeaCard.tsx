import Ionicons from '@expo/vector-icons/Ionicons';
import type { Idea } from '@my-people/api-client';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { confirmAction, Notice, useApiAction, figmaStyles, px } from '@my-people/mobile-ui';

import { Label, PlainButton } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { useTimeAgo } from '@/lib/useTimeAgo';

import { IdeaAppealSection } from './IdeaAppealSection';

/** Figma H13's state pills: green while a moderator checks it, blue once published. */
const STATE_PILL: Record<Idea['state'], { background: string; color: string }> = {
  pending: { background: homeColors.shortcutGreen, color: homeColors.shortcutGreenIcon },
  published: { background: homeColors.shortcutBlue, color: homeColors.shortcutBlueIcon },
  rejected: { background: colors.primaryContainer, color: colors.primary },
  withdrawn: { background: colors.surfaceVariant, color: colors.textSecondary },
};

/**
 * One idea as Figma H13 draws it: the amber bulb tile, the title, "Education · 3 days ago", the
 * Support button with its count (red once the member supports it) and the state pill. Support
 * never approves anything and an author cannot support their own idea (FR-IDEA-004). The author
 * also sees, when it applies, the moderator's reason, the edited version others see (D12), their one
 * appeal, and Withdraw.
 */
export function IdeaCard({ idea, onChanged }: { idea: Idea; onChanged: () => void }) {
  const { t } = useTranslation();
  const ago = useTimeAgo();
  const support = useApiAction(async () => {
    await api().setIdeaSupport(idea.id, !idea.supported);
    onChanged();
  });
  const withdraw = useApiAction(async () => {
    const yes = await confirmAction({
      title: t('m.ideas.withdrawTitle'),
      message: t('m.ideas.withdrawBody'),
      confirmLabel: t('m.ideas.withdraw'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (!yes) return;
    await api().withdrawIdea(idea.id);
    onChanged();
  });
  const error = support.error ?? withdraw.error;
  const published = idea.state === 'published';
  const canSupport = published && !idea.mine;
  const pill = STATE_PILL[idea.state];
  const supportLabel = idea.supported
    ? t('m.ideas.supportedCount', { count: idea.supports })
    : t('m.ideas.supportCount', { count: idea.supports });

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.tile}>
          <Ionicons name="bulb-outline" size={px(22)} color={homeColors.shortcutAmberIcon} />
        </View>
        <View style={styles.text}>
          <Label size={15} weight={700} color={identityColors.black}>
            {idea.title}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {`${t(`m.ideas.category_${idea.category}`)} · ${ago(idea.createdAt)}`}
          </Label>
        </View>
      </View>

      <View style={styles.bottom}>
        {published ? (
          <Pressable
            onPress={() => void support.run()}
            disabled={!canSupport || support.busy}
            accessibilityRole="button"
            accessibilityLabel={supportLabel}
            accessibilityHint={canSupport ? t('m.ideas.supportHint') : undefined}
            accessibilityState={{ disabled: !canSupport, selected: idea.supported }}
            style={({ pressed }) => [styles.support, idea.supported ? styles.supportOn : styles.supportOff, pressed && styles.pressed]}>
            <Ionicons name="heart-outline" size={px(16)} color={idea.supported ? colors.onPrimary : identityColors.black} />
            <Label size={15} weight={500} color={idea.supported ? colors.onPrimary : identityColors.black}>
              {supportLabel}
            </Label>
          </Pressable>
        ) : (
          <View />
        )}
        <View style={[styles.pill, { backgroundColor: pill.background }]}>
          <Label size={13} weight={600} color={pill.color}>
            {t(`m.ideas.state_${idea.state}`)}
          </Label>
        </View>
      </View>

      {idea.mine && idea.state === 'rejected' && idea.moderationReason ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.ideas.reasonLine', { reason: idea.moderationReason })}
        </Label>
      ) : null}
      {idea.mine && idea.editedByModerator ? (
        <Notice tone="info" title={t('m.ideas.editedTitle')}>
          {[idea.publishedTitle, idea.publishedBenefit].filter(Boolean).join(' · ') || t('m.ideas.editedBody')}
        </Notice>
      ) : null}
      {idea.mine ? <IdeaAppealSection idea={idea} onChanged={onChanged} /> : null}
      {error ? <Notice tone="error">{errorMessage(t, error, 'ideas')}</Notice> : null}
      {idea.mine && (idea.state === 'pending' || published) ? (
        <PlainButton label={t('m.ideas.withdraw')} onPress={() => void withdraw.run()} />
      ) : null}
    </View>
  );
}

const styles = figmaStyles({
  pressed: { opacity: 0.8 },
  // Figma 67:2896: 10 in on every side, the button row 12 under the title.
  card: { gap: 12, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  top: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.shortcutAmber },
  text: { flex: 1, minWidth: 0 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 17 },
  support: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minWidth: 134, height: 41, paddingHorizontal: 12, borderRadius: 12 },
  supportOn: { backgroundColor: colors.primary },
  supportOff: { borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  pill: { minWidth: 97, height: 24, paddingHorizontal: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
