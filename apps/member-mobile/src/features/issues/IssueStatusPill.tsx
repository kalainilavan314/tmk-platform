import type { IssueStatus } from '@my-people/api-client';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { colors, homeColors } from '@my-people/design-tokens/mobile';

import { Label } from '@/features/identity/parts';
import { figmaStyles, px } from '@my-people/mobile-ui';

/** Figma H05's pill colours: gold while work goes on, blue while reviewed, green words and tick on blue when resolved. */
const PILL: Record<IssueStatus, { background: string; color: string }> = {
  received: { background: colors.surfaceVariant, color: colors.textSecondary },
  needs_details: { background: homeColors.shortcutAmber, color: homeColors.shortcutAmberIcon },
  under_review: { background: homeColors.shortcutBlue, color: homeColors.shortcutBlueIcon },
  in_progress: { background: homeColors.shortcutAmber, color: homeColors.shortcutAmberIcon },
  resolved: { background: homeColors.shortcutBlue, color: homeColors.shortcutGreenIcon },
  declined: { background: colors.primaryContainer, color: colors.primary },
  withdrawn: { background: colors.surfaceVariant, color: colors.textSecondary },
};

/**
 * The issue's status in words on its coloured pill, never colour alone (FR-RPT-003). H05's list pill
 * is round and bold; H06's pill on the cover ("cover") is Figma's 24 px, radius 10, semibold.
 */
export function IssueStatusPill({ status, shape = 'list' }: { status: IssueStatus; shape?: 'list' | 'cover' }) {
  const { t } = useTranslation();
  const pill = PILL[status];
  const cover = shape === 'cover';
  return (
    <View style={[cover ? styles.cover : styles.pill, { backgroundColor: pill.background }]}>
      {status === 'resolved' && !cover ? <ResolvedTick color={pill.color} /> : null}
      <Label size={13} weight={cover ? 600 : 700} color={pill.color}>
        {t(`m.issues.status_${status}`)}
      </Label>
    </View>
  );
}

/** Figma 61:1509: the small hand-drawn tick before "Resolved". */
function ResolvedTick({ color }: { color: string }) {
  return (
    <Svg width={px(10.83)} height={px(8.83)} viewBox="0 0 10.8335 8.83354">
      <Path
        d="M0.75 5.7502C0.75 5.7502 1.75 5.7502 3.08333 8.08354C3.08333 8.08354 6.78933 1.9722 10.0833 0.750204"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

const styles = figmaStyles({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 25, paddingLeft: 7, paddingRight: 10, borderRadius: 20, alignSelf: 'flex-start' },
  cover: { height: 24, minWidth: 88, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
});
