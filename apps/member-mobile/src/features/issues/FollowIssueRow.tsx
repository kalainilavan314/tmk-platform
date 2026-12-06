import Ionicons from '@expo/vector-icons/Ionicons';
import type { IssueDetail } from '@my-people/api-client';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { Notice, useApiAction } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

import { issueErrorMessage } from './issueErrors';

/**
 * Figma H06's follow line: the people tile, then whether the member follows the issue (FR-RPT-005).
 * Figma's "14 members follow this" needs a follower count the server does not give, so the line
 * says what following does and carries the Follow or Stop following button instead.
 */
export function FollowIssueRow({ issue, reload }: { issue: IssueDetail; reload: () => void }) {
  const { t } = useTranslation();
  const follow = useApiAction(async () => {
    await api().setIssueFollowing(issue.id, !issue.following);
    reload();
  });
  const label = issue.following ? t('m.issues.unfollow') : t('m.issues.followShort');

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.tile} accessible={false}>
          <Ionicons name="people-outline" size={21} color={colors.text} />
        </View>
        <View style={styles.text}>
          <Label size={15} weight={700} color={colors.text}>
            {issue.following ? t('m.issues.youFollow') : t('m.issues.follow')}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {t('m.issues.followersGetUpdates')}
          </Label>
        </View>
        <Pressable
          onPress={() => {
            if (!follow.busy) void follow.run();
          }}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ busy: follow.busy }}
          hitSlop={4}
          style={({ pressed }) => [styles.button, issue.following ? styles.buttonQuiet : styles.buttonMain, pressed && styles.pressed]}>
          {follow.busy ? (
            <ActivityIndicator size="small" color={issue.following ? colors.text : colors.onPrimary} />
          ) : (
            <Label size={13} weight={700} color={issue.following ? colors.text : colors.onPrimary}>
              {label}
            </Label>
          )}
        </Pressable>
      </View>
      {follow.error ? <Notice tone="error">{issueErrorMessage(t, follow.error)}</Notice> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceVariant },
  text: { flex: 1, minWidth: 0 },
  button: { minHeight: 40, minWidth: 76, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  buttonMain: { backgroundColor: colors.primary },
  buttonQuiet: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  pressed: { opacity: 0.8 },
});
