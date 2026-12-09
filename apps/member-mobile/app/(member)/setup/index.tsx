import Ionicons from '@expo/vector-icons/Ionicons';
import type { RegistrationProgress } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment, type ComponentProps } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, confirmAction, useApiQuery, useMember, useSession, figmaStyles, px } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { ZigzagEdge } from '@/components/ZigzagEdge';
import { Card, Divider, IconRow, IconTile, Label, PlainButton } from '@/features/identity/parts';
import { setupSteps, type SetupKey, type SetupStep } from '@/features/setup/setupSteps';
import { clearFieldVisits } from '@/features/staff/fieldVisits/visitStore';
import { api } from '@/lib/api';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ICONS: Record<SetupKey, IconName> = {
  account: 'person-outline',
  document: 'card-outline',
  selfie: 'camera-outline',
  submit: 'document-text-outline',
  update: 'refresh-outline',
  profile: 'person-circle-outline',
};

/**
 * A18 Resume setup, as the owner's Figma draws it: a red header with the emblem, "Welcome back", how
 * many of the five steps are done and a gold progress bar over the zig-zag edge; the finished steps
 * ticked in one card, the next step in a red-edged card, the later ones locked; Continue setup and Sign Out.
 * The API owns completion, so a stale phone can never skip a step or bypass consent.
 */
export default function SetupScreen() {
  const progress = useApiQuery(() => api().getMyRegistrationProgress());
  return (
    <View style={styles.page}>
      <QueryView query={progress}>{(data) => <ResumeSetup progress={data} />}</QueryView>
    </View>
  );
}

function ResumeSetup({ progress }: { progress: RegistrationProgress }) {
  const { t } = useTranslation();
  const member = useMember();
  const { signOut } = useSession();
  const firstName = member.fullName.split(' ')[0] ?? member.fullName;
  const steps = setupSteps(progress);
  const finished = steps.filter((step) => step.done);
  const next = steps.find((step) => !step.done && !step.locked) ?? null;
  const later = steps.filter((step) => !step.done && step !== next);

  const confirmSignOut = async () => {
    const confirmed = await confirmAction({
      title: t('m.common.signOut'),
      message: t('m.common.signOutConfirm'),
      confirmLabel: t('m.common.signOut'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (!confirmed) return;
    // Field visits waiting on this phone are member data: none stays after signing out.
    await clearFieldVisits().catch(() => undefined);
    await signOut();
  };

  const doneDetail = (step: SetupStep) => (step.key === 'document' ? t(`m.setup.done_document_${progress.route}`) : t(`m.setup.done_${step.key}`));

  return (
    <>
      <SafeAreaView edges={['top']} style={styles.hero}>
        <View style={styles.welcome}>
          <View style={styles.emblem} accessible={false}>
            <View style={styles.emblemDisc} />
            <Image source={require('../../../assets/brand/logo.png')} style={styles.emblemImage} resizeMode="contain" accessible={false} />
          </View>
          <View style={styles.flex}>
            <Label size={15} weight={700} color={colors.onPrimary}>
              {t('m.setup.welcomeBack', { name: firstName })}
            </Label>
            <Label size={13} color={identityColors.heroLine}>
              {t('m.setup.progressSaved')}
            </Label>
          </View>
        </View>
        <View style={styles.heroText}>
          <Label size={26} weight={700} color={colors.onPrimary} header>
            {t('m.setup.stepsDone', { done: finished.length, total: steps.length })}
          </Label>
          <View
            style={styles.progress}
            accessible
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: steps.length, now: finished.length }}>
            {steps.map((step) => (
              <View key={step.key} style={[styles.segment, step.done && styles.segmentDone]} />
            ))}
          </View>
        </View>
      </SafeAreaView>
      <ZigzagEdge />

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        <View style={styles.column}>
          <Card style={styles.finished}>
            {finished.map((step, index) => (
              <Fragment key={step.key}>
                {index > 0 ? <Divider /> : null}
                <IconRow
                  tile={<IconTile icon="checkmark" background={identityColors.acceptedTile} color={colors.successText} size={20} />}
                  title={t(`m.setup.group_${step.key}`)}
                  detail={doneDetail(step)}
                />
              </Fragment>
            ))}
          </Card>

          <View style={styles.open}>
            {next ? (
              <Pressable
                onPress={() => router.push(next.href)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.stepCard, styles.nextCard, pressed && styles.pressed]}>
                <IconRow
                  tile={<IconTile icon={ICONS[next.key]} background={colors.primary} color={colors.onPrimary} size={18} />}
                  title={t(`m.setup.group_${next.key}`)}
                  detail={next.key === 'update' ? t('m.setup.updateDetail') : t('m.setup.nextIn', { count: next.minutes })}
                  right={<Ionicons name="chevron-forward" size={px(18)} color={colors.primary} accessible={false} />}
                />
              </Pressable>
            ) : null}
            {later.map((step) => (
              <View key={step.key} style={styles.stepCard}>
                <IconRow
                  tile={<IconTile icon="lock-closed-outline" background={colors.surfaceVariant} color={colors.text} size={18} />}
                  title={t(`m.setup.group_${step.key}`)}
                  detail={step.locked ? t('m.setup.afterApproval') : t('m.setup.pending')}
                />
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <View style={styles.footerColumn}>
          {next ? (
            <Button label={t('m.setup.continue')} onPress={() => router.push(next.href)} />
          ) : (
            <Button label={t('m.setup.viewReview')} onPress={() => router.push('/verify')} />
          )}
          <PlainButton label={t('m.common.signOut')} onPress={() => void confirmSignOut()} />
        </View>
      </SafeAreaView>
    </>
  );
}

const styles = figmaStyles({
  page: { flex: 1, backgroundColor: colors.page },
  flex: { flex: 1 },
  hero: { backgroundColor: colors.primary, paddingHorizontal: 31, paddingTop: 22, paddingBottom: 22 },
  welcome: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  emblem: { width: 55, height: 55, alignItems: 'center', justifyContent: 'center' },
  emblemDisc: { position: 'absolute', width: 53, height: 53, borderRadius: 27, backgroundColor: colors.card },
  emblemImage: { width: 55, height: 55 },
  heroText: { gap: 15, marginTop: 26 },
  progress: { flexDirection: 'row', gap: 9 },
  segment: { flex: 1, height: 6, borderRadius: 20, backgroundColor: identityColors.progressOnRed },
  segmentDone: { backgroundColor: identityColors.progressGold },
  body: { flex: 1, borderBottomWidth: 1, borderBottomColor: colors.border },
  bodyContent: { paddingHorizontal: 30, paddingTop: 25, paddingBottom: 28 },
  column: { width: '100%', maxWidth: 380, alignSelf: 'center', gap: 26 },
  finished: { paddingTop: 19, paddingBottom: 10, gap: 13 },
  open: { gap: 25 },
  stepCard: { minHeight: 71, justifyContent: 'center', borderRadius: 15, padding: 10, paddingLeft: 20, backgroundColor: colors.card },
  nextCard: { borderWidth: 1, borderColor: colors.primary, paddingLeft: 16 },
  pressed: { opacity: 0.85 },
  footer: { backgroundColor: colors.card, paddingHorizontal: 30, paddingTop: 48, paddingBottom: 18 },
  footerColumn: { width: '100%', maxWidth: 382, alignSelf: 'center', gap: 14 },
});
