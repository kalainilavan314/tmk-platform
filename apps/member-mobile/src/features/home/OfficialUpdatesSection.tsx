import type { OfficialStatement } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { colors, homeColors } from '@my-people/design-tokens/mobile';
import { useApiQuery, useLocalized, useReloadOnFocus, figmaStyles, px } from '@my-people/mobile-ui';

import { Label } from '@/features/identity/parts';
import { api } from '@/lib/api';
import { useTimeAgo } from '@/lib/useTimeAgo';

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
  const ago = useTimeAgo();
  const localized = useLocalized();
  const title = localized(statement.latest.titleEn, statement.latest.titleTa);
  const label = !statement.signed
    ? t('m.official.notVerifiedLabel')
    : statement.state === 'withdrawn'
      ? t('m.official.withdrawnLabel')
      : t('m.home.signedStatement');
  const detail = `${label} · ${ago(statement.lastPublishedAt)}`;
  const verified = statement.signed && statement.state === 'published';

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/official/updates/[id]', params: { id: statement.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.tile} accessible={false}>
        <SpeakerIcon />
      </View>
      <View style={styles.text}>
        <Label size={15} weight={700} color={colors.textSecondary}>
          {title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {detail}
        </Label>
      </View>
      {verified ? <ShieldIcon /> : null}
    </Pressable>
  );
}

/** Figma 59:215 (icon-park speaker-one), 19 px, red. */
function SpeakerIcon() {
  return (
    <Svg width={px(19)} height={px(19)} viewBox="0 0 19 19">
      <Path
        d="M5.9375 5.9375H1.58333V13.0625H5.9375M5.9375 5.9375V13.0625M5.9375 5.9375L13.0625 3.16667V15.8333L5.9375 13.0625M15.8333 6.72917H16.625M15.4375 9.89583H17.4167M15.8333 13.0625H16.625"
        stroke={colors.primary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/** Figma 59:214: the green shield with a tick, shown only when the signature verifies. */
function ShieldIcon() {
  return (
    <Svg width={px(23)} height={px(26)} viewBox="0 0 23 26">
      <Path
        d="M15.4375 10.3333L10.1875 15.6667L7.5625 13M1 3.66667V13.0743C1 17.1145 3.24703 20.808 6.80426 22.6148L11.5 25L16.1957 22.6148C19.753 20.808 22 17.1145 22 13.0743V3.66667L21.0852 3.76992C17.8711 4.13271 14.6385 3.27736 12.007 1.36792L11.5 1L10.993 1.36792C8.36152 3.27736 5.12881 4.13271 1.9148 3.76992L1 3.66667Z"
        stroke={colors.successText}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

const styles = figmaStyles({
  section: { gap: 8 },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 15, backgroundColor: colors.card },
  pressed: { opacity: 0.85 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: homeColors.updateTile },
  text: { flex: 1, minWidth: 0 },
});
