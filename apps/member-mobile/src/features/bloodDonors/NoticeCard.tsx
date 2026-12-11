import Ionicons from '@expo/vector-icons/Ionicons';
import type { BloodNotice } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDateTime, px, useLanguage } from '@my-people/mobile-ui';

import { Card, Label, Pill } from '@/features/identity/parts';

import { ANSWER_PILL, NOTICE_STATE_PILL, URGENCY_PILL } from './labels';

/** A request the donor was told about (M38): who asks, how urgent, by when, and the donor's answer. */
export function NoticeCard({ notice }: { notice: BloodNotice }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const urgency = t(`m.bloodDonors.urgency_${notice.urgency}`);
  const answer = t(`m.bloodDonors.answer_${notice.answer}`);
  const neededBy = t('m.bloodDonors.neededBy', { time: formatDateTime(notice.neededBy, language) });
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/blood-donors/requests/[id]', params: { id: notice.requestId } })}
      accessibilityRole="button"
      accessibilityLabel={`${notice.partnerName}. ${notice.bloodGroup}. ${urgency}. ${neededBy}. ${answer}`}
      accessibilityHint={t('m.bloodDonors.opensRequest')}
      style={({ pressed }) => pressed && styles.pressed}>
      <Card style={styles.card}>
        <View style={styles.group} accessible={false}>
          <Label size={18} weight={700} color={colors.primary}>
            {notice.bloodGroup}
          </Label>
        </View>
        <View style={styles.flex}>
          <Label size={15} weight={700}>
            {notice.partnerName}
          </Label>
          <Label size={13} color={colors.textMuted}>
            {neededBy}
          </Label>
          <View style={styles.tags}>
            <Pill tone={URGENCY_PILL[notice.urgency]} label={urgency} />
            {notice.state === 'open' ? (
              <Pill tone={ANSWER_PILL[notice.answer]} label={answer} />
            ) : (
              <Pill tone={NOTICE_STATE_PILL[notice.state]} label={t(`m.bloodDonors.noticeState_${notice.state}`)} />
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={px(20)} color={colors.textSecondary} accessible={false} />
      </Card>
    </Pressable>
  );
}

const styles = figmaStyles({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, paddingVertical: 12 },
  group: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: identityColors.dangerPanel },
  flex: { flex: 1, gap: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  pressed: { opacity: 0.85 },
});
