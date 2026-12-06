import Ionicons from '@expo/vector-icons/Ionicons';
import type { IssueStatus } from '@my-people/api-client';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors } from '@my-people/design-tokens/mobile';

import { Label } from '@/features/identity/parts';

/** Figma H05's pill colours: gold while work goes on, blue while reviewed, green with a tick when resolved. */
const PILL: Record<IssueStatus, { background: string; color: string }> = {
  received: { background: colors.surfaceVariant, color: colors.textSecondary },
  needs_details: { background: homeColors.shortcutAmber, color: homeColors.shortcutAmberIcon },
  under_review: { background: homeColors.shortcutBlue, color: homeColors.shortcutBlueIcon },
  in_progress: { background: homeColors.shortcutAmber, color: homeColors.shortcutAmberIcon },
  resolved: { background: homeColors.shortcutGreen, color: homeColors.shortcutGreenIcon },
  declined: { background: colors.primaryContainer, color: colors.primary },
};

/** The issue's status in words on its coloured pill, never colour alone (FR-RPT-003). */
export function IssueStatusPill({ status }: { status: IssueStatus }) {
  const { t } = useTranslation();
  const pill = PILL[status];
  return (
    <View style={[styles.pill, { backgroundColor: pill.background }]}>
      {status === 'resolved' ? <Ionicons name="checkmark" size={12} color={pill.color} accessible={false} /> : null}
      <Label size={13} weight={700} color={pill.color}>
        {t(`m.issues.status_${status}`)}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 25, paddingLeft: 7, paddingRight: 10, borderRadius: 20, alignSelf: 'flex-start' },
});
