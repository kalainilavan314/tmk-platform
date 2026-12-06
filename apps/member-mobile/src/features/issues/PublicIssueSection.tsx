import type { IssueDetail } from '@my-people/api-client';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, spacing } from '@my-people/design-tokens/mobile';
import { AppText, formatDateTime, SurfaceCard, useLanguage } from '@my-people/mobile-ui';

import { AddInformationForm } from './AddInformationForm';

/**
 * Under H06's summary, progress and follow line, for members in the area: the approved additions
 * from other members, never who reported it or how to reach them, and the form to add what they
 * know (FR-RPT-006).
 */
export function PublicIssueSection({ issue, reload }: { issue: IssueDetail; reload: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <>
      {issue.communityUpdates.length > 0 ? (
        <>
          <AppText step="section" accessibilityRole="header">
            {t('m.issues.communityUpdates')}
          </AppText>
          <SurfaceCard style={styles.list}>
            {issue.communityUpdates.map((update, index) => (
              <View key={`${update.createdAt}-${index}`} style={[styles.item, index > 0 && styles.itemDivider]}>
                <AppText step="body">{update.body}</AppText>
                <AppText step="caption" tone="muted">
                  {formatDateTime(update.createdAt, language)}
                </AppText>
              </View>
            ))}
          </SurfaceCard>
        </>
      ) : null}

      {issue.canAddInformation ? <AddInformationForm issueId={issue.id} mode="add" onSent={reload} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: 0, gap: 0, overflow: 'hidden' },
  item: { padding: spacing[4], gap: spacing[1] },
  itemDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
});
