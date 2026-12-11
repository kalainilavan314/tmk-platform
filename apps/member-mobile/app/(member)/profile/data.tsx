import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, iconSize, radius, spacing } from '@my-people/design-tokens/mobile';

import {
  AppText,
  Screen,
  SurfaceCard,
  useApiQuery,
  useLocalized,
  figmaStyles,
  px,
} from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { api } from '@/lib/api';
import { CopyRequest, DATA_ICONS, RequestCard } from '@/features/profile/requests';

/**
 * "What we keep and why" (P06): the identity data we keep and why (FR-PROF-010), and data-subject
 * requests with receipts: a copy of one's data, or closing the account with
 * the password and a code, reviewed by the DPO and never deleted at once.
 */
export default function DataScreen() {
  const { t } = useTranslation();
  const localized = useLocalized();
  const notice = useApiQuery(() => api().getIdentityDataNotice());
  const requests = useApiQuery(() => api().listMyPrivacyRequests());

  return (
    <Screen
      edges={['bottom']}
      maxContentWidth={720}
      onRefresh={requests.reload}
      refreshing={requests.loading && requests.data !== undefined}>
      <AppText step="section" accessibilityRole="header" style={styles.sectionTitle}>
        {t('m.profile.identityData')}
      </AppText>
      <QueryView query={notice}>
        {(items) => (
          <SurfaceCard style={styles.dataCard}>
            {items.map((item, index) => (
              <View key={item.dataEn} style={[styles.item, index > 0 && styles.itemDivider]}>
                <View style={styles.itemIcon}>
                  <Ionicons
                    name={DATA_ICONS[index] ?? 'document-text-outline'}
                    size={px(iconSize.action)}
                    color={colors.primary}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                  />
                </View>
                <View style={styles.itemCopy}>
                  <AppText step="label" style={styles.itemTitle}>{localized(item.dataEn, item.dataTa)}</AppText>
                  <AppText step="secondary" tone="secondary" style={styles.itemBody}>
                    {localized(item.purposeEn, item.purposeTa)}
                  </AppText>
                  <AppText step="secondary" tone="muted" style={styles.itemBody}>
                    {localized(item.retentionEn, item.retentionTa)}
                  </AppText>
                </View>
              </View>
            ))}
          </SurfaceCard>
        )}
      </QueryView>

      <AppText step="section" accessibilityRole="header" style={styles.sectionTitle}>
        {t('m.profile.privacyActions')}
      </AppText>
      <View style={styles.actions}>
        <CopyRequest onSent={requests.reload} />
      </View>

      <AppText step="section" accessibilityRole="header" style={styles.sectionTitle}>
        {t('m.profile.requests')}
      </AppText>
      <QueryView query={requests}>
        {(list) =>
          list.length === 0 ? (
            <SurfaceCard style={styles.emptyState}>
              <View style={styles.itemIcon}>
                <Ionicons name="document-text-outline" size={px(iconSize.action)} color={colors.primary} />
              </View>
              <AppText step="secondary" tone="secondary" style={styles.flex}>
                {t('m.common.empty')}
              </AppText>
            </SurfaceCard>
          ) : (
            list.map((request) => <RequestCard key={request.id} request={request} />)
          )
        }
      </QueryView>
    </Screen>
  );
}

const styles = figmaStyles({
  sectionTitle: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
  dataCard: { padding: 0, gap: 0, overflow: 'hidden' },
  item: {
    position: 'relative',
    minHeight: 112,
    padding: spacing[3],
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    overflow: 'hidden',
  },
  itemDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  itemIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.card,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCopy: { flex: 1, gap: 1, paddingRight: spacing[3] },
  itemTitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  itemBody: { fontSize: 15, lineHeight: 22 },
  actions: { gap: spacing[3] },
  emptyState: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  requestCard: { gap: spacing[3] },
  requestHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  requestTitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  flex: { flex: 1 },
});
