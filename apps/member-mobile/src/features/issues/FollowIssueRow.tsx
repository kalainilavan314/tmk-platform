import type { IssueDetail } from '@my-people/api-client';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@my-people/design-tokens/mobile';
import { Notice, useApiAction, figmaStyles, px } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

import { issueErrorMessage } from './issueErrors';

// Figma's coolicons users-round, 21 px.
const USERS =
  'M3 19C3 17.5855 3.5619 16.229 4.5621 15.2288C5.56229 14.2286 6.91885 13.6667 8.33333 13.6667C9.74782 13.6667 11.1044 14.2286 12.1046 15.2288C13.1048 16.229 13.6667 17.5855 13.6667 19M13.6667 3C14.6097 3 15.514 3.3746 16.1808 4.0414C16.8476 4.70819 17.2222 5.61256 17.2222 6.55556C17.2222 7.49855 16.8476 8.40292 16.1808 9.06971C15.514 9.73651 14.6097 10.1111 13.6667 10.1111M14.5556 13.6667C17.0098 13.6667 19 16.0542 19 19M4.77778 6.55556C4.77778 7.49855 5.15238 8.40292 5.81918 9.06971C6.48597 9.73651 7.39034 10.1111 8.33333 10.1111C9.27633 10.1111 10.1807 9.73651 10.8475 9.06971C11.5143 8.40292 11.8889 7.49855 11.8889 6.55556C11.8889 5.61256 11.5143 4.70819 10.8475 4.0414C10.1807 3.3746 9.27633 3 8.33333 3C7.39034 3 6.48597 3.3746 5.81918 4.0414C5.15238 4.70819 4.77778 5.61256 4.77778 6.55556Z';

/**
 * Figma H06's follow line: the people tile, "14 members follow this" and "Followers get each
 * update". Tapping the line follows the issue, or stops following it (FR-RPT-005); while the member
 * follows, the second line says they get each update. The count is a number only, never who.
 */
export function FollowIssueRow({ issue, reload }: { issue: IssueDetail; reload: () => void }) {
  const { t } = useTranslation();
  const follow = useApiAction(async () => {
    await api().setIssueFollowing(issue.id, !issue.following);
    reload();
  });

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => {
          if (!follow.busy) void follow.run();
        }}
        accessibilityRole="switch"
        accessibilityState={{ checked: issue.following, busy: follow.busy }}
        aria-checked={issue.following}
        accessibilityLabel={`${t('m.issues.followerCount', { count: issue.followers })}. ${t('m.issues.follow')}`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <View style={styles.tile}>
          {follow.busy ? (
            <ActivityIndicator size="small" color={colors.textSecondary} />
          ) : (
            <Svg width={px(21)} height={px(21)} viewBox="0 0 21 21">
              <Path d={USERS} stroke={colors.textSecondary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          )}
        </View>
        <View style={styles.text}>
          <Label size={15} weight={700} color={colors.text}>
            {t('m.issues.followerCount', { count: issue.followers })}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {issue.following ? t('m.issues.youGetUpdates') : t('m.issues.followersGetUpdates')}
          </Label>
        </View>
      </Pressable>
      {follow.error ? <Notice tone="error">{issueErrorMessage(t, follow.error)}</Notice> : null}
    </View>
  );
}

const styles = figmaStyles({
  wrap: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceVariant },
  text: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.8 },
});
