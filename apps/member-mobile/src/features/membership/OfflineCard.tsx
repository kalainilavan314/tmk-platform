import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDateTime, px, useLanguage, type OfflineCardPreview } from '@my-people/mobile-ui';

import { Label, Pill } from '@/features/identity/parts';

/**
 * C03: a saved copy of the card without a code, under Figma's amber "Saved copy" banner. A
 * coordinator must check current status online, so the code space says it needs a connection.
 */
export function OfflineCard({ preview }: { preview: OfflineCardPreview }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const area = [preview.gnName, preview.districtName].filter(Boolean).join(', ');

  return (
    <View style={styles.content}>
      <View style={styles.banner}>
        <Ionicons name="cloud-offline-outline" size={px(20)} color={identityColors.amberText} accessible={false} />
        <Label size={13} color={identityColors.amberText} style={styles.flex}>
          <Label size={13} weight={700} color={identityColors.amberText}>
            {`${t('m.card.savedCopy')} `}
          </Label>
          {t('m.card.lastSynced', { time: formatDateTime(preview.syncedAt, language) })}
        </Label>
      </View>

      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Label size={22} weight={700} color={colors.onPrimary}>
            TMK
          </Label>
          <Label size={13} color={homeColors.welcome}>
            {t('m.card.cachedAt', { time: formatDateTime(preview.syncedAt, language) })}
          </Label>
        </View>
        <View style={styles.cardBody}>
          <Label size={22} weight={700}>
            {preview.displayName}
          </Label>
          <Label size={18} weight={700}>
            {preview.memberCode}
          </Label>
          <Pill tone="amber" label={t('m.card.statusAsOfSync')} />
        </View>
        {area ? (
          <View style={styles.cardFoot}>
            <Label size={13} color={colors.onPrimary}>
              {t('m.card.area')}
            </Label>
            <Label size={15} weight={700} color={colors.onPrimary}>
              {area}
            </Label>
          </View>
        ) : null}
      </View>

      <View style={styles.codeOff} accessibilityRole="text">
        <Ionicons name="qr-code-outline" size={px(22)} color={colors.text} accessible={false} />
        <Label size={18} color={colors.text}>
          {t('m.card.codeNeedsConnection')}
        </Label>
      </View>
      <View style={styles.note}>
        <Label size={13} color={identityColors.black}>
          {t('m.card.offlineNote')}
        </Label>
      </View>
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  content: { gap: 16 },
  banner: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, borderRadius: 15, backgroundColor: identityColors.amberPanel },
  // The cached card in Figma's deeper red with a gold edge, as C03 draws it.
  card: { borderRadius: 24, borderWidth: 2, borderColor: identityColors.progressGold, overflow: 'hidden', backgroundColor: colors.card },
  cardTop: { backgroundColor: colors.primaryDark, paddingHorizontal: 20, paddingVertical: 16 },
  cardBody: { paddingHorizontal: 20, paddingVertical: 16, gap: 6 },
  cardFoot: { backgroundColor: colors.primaryDark, paddingHorizontal: 20, paddingVertical: 12 },
  codeOff: { height: 50, borderRadius: 12, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: identityColors.chipEdge },
  note: { borderRadius: 10, borderWidth: 1, borderColor: identityColors.chipEdge, backgroundColor: colors.card, paddingHorizontal: 10, paddingVertical: 12 },
});
