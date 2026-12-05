import Ionicons from '@expo/vector-icons/Ionicons';
import type { OfficialStatement } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors } from '@my-people/design-tokens/mobile';
import { formatDate, useApiQuery, useLanguage, useLocalized, useReloadOnFocus } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';

import { SectionTitle } from './SectionTitle';

/**
 * H01's "Official updates": the newest statement, with "Signed statement" and the green shield only
 * when its signature verifies (BR-148). Left out while official content is switched off or empty.
 */
export function OfficialUpdatesSection() {
  const { t } = useTranslation();
  const statements = useApiQuery(() => api().listOfficialStatements(1));
  useReloadOnFocus(statements.reload);
  const latest = statements.data?.[0];
  if (!latest) return null;

  return (
    <View style={styles.section}>
      <SectionTitle title={t('m.home.officialUpdates')} action={t('m.common.seeAll')} onAction={() => router.push('/official/updates')} />
      <UpdateRow statement={latest} />
    </View>
  );
}

function UpdateRow({ statement }: { statement: OfficialStatement }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  const title = localized(statement.latest.titleEn, statement.latest.titleTa);
  const label = !statement.signed
    ? t('m.official.notVerifiedLabel')
    : statement.state === 'withdrawn'
      ? t('m.official.withdrawnLabel')
      : t('m.home.signedStatement');
  const detail = `${label} · ${formatDate(statement.lastPublishedAt, language)}`;
  const verified = statement.signed && statement.state === 'published';

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/official/updates/[id]', params: { id: statement.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.tile} accessible={false}>
        <Ionicons name="megaphone-outline" size={19} color={colors.primary} />
      </View>
      <View style={styles.text}>
        <Label size={15} weight={700} color={colors.textSecondary}>
          {title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {detail}
        </Label>
      </View>
      {verified ? <Ionicons name="shield-checkmark-outline" size={22} color={colors.successText} accessible={false} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  pressed: { opacity: 0.85 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.updateTile },
  text: { flex: 1, minWidth: 0 },
});
