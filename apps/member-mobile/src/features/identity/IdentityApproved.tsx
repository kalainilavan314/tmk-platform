import type { IdentityReview } from '@my-people/api-client';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@my-people/design-tokens/mobile';
import { Button, formatDate, useLanguage, useMember } from '@my-people/mobile-ui';

import { AvatarMark, Card, Divider, Label, Pill, PlainButton } from './parts';

/** One line of the summary: a grey name on the left, its state on the right. */
function SummaryLine({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <View style={styles.line}>
      <Label size={15} color={colors.textMuted} style={styles.flex}>
        {name}
      </Label>
      {children}
    </View>
  );
}

/**
 * A12 "Identity verified": the welcome, what is now confirmed and where the member card is, then the
 * optional profile questions (A15) and the card. Membership is separate from identity (BR-016); the
 * card opens from the Card tab.
 */
export function IdentityApproved({ review }: { review: IdentityReview | null }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const member = useMember();
  const firstName = member.fullName.split(' ')[0] ?? member.fullName;
  const verifiedOn = review?.decidedAt ?? member.verifiedAt;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.column}>
          <View style={styles.hero}>
            <AvatarMark />
            <Label size={30} weight={700} align="center" header>
              {t('m.verify.identityVerified')}
            </Label>
            <Label size={15} color={colors.textMuted} align="center">
              {t('m.verify.welcomeVerified', { name: firstName })}
            </Label>
          </View>
          <Card style={styles.summary}>
            <SummaryLine name={t('m.verify.identityLine')}>
              <Pill tone="green" tick label={t('m.verify.status_verified')} />
            </SummaryLine>
            <Divider />
            <SummaryLine name={t('m.verify.verifiedOn')}>
              <Label size={13} weight={600}>
                {verifiedOn ? formatDate(verifiedOn, language) : '—'}
              </Label>
            </SummaryLine>
            <Divider />
            <SummaryLine name={t('m.verify.memberCard')}>
              <Label size={13} weight={600}>
                {t('m.verify.cardInTab')}
              </Label>
            </SummaryLine>
          </Card>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button label={t('m.verify.completeProfile')} onPress={() => router.push('/setup/survey')} />
        <PlainButton label={t('m.verify.seeCard')} icon="card-outline" color={colors.text} onPress={() => router.replace('/card')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 29, paddingVertical: 32 },
  column: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 24 },
  hero: { alignItems: 'center', gap: 20 },
  summary: { paddingTop: 19, gap: 13 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24 },
  footer: { paddingHorizontal: 28, paddingBottom: 18, gap: 14, width: '100%', maxWidth: 440, alignSelf: 'center' },
});
