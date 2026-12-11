import Ionicons from '@expo/vector-icons/Ionicons';
import type { SecurityAlert, SecurityAlertAnswer } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, formatDateTime, px, useApiAction, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, Panel, Pill } from '@/features/identity/parts';
import { SectionTitle } from '@/features/profile/parts';
import { deviceName } from '@/features/profile/deviceName';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/**
 * M50 Security alerts: an unusual sign-in asks "Was this you?" (FR-AUTH-018). "No, secure account" signs out
 * every other device and leads to a new password; answered alerts stay in the history with the answer.
 */
export default function SecurityAlertsScreen() {
  const { t } = useTranslation();
  const alerts = useApiQuery(() => api().listSecurityAlerts());
  const [secured, setSecured] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile/settings'));
  const answer = useApiAction(async (alertId: string, reply: SecurityAlertAnswer) => {
    await api().answerSecurityAlert(alertId, reply);
    if (reply === 'not_me') setSecured(true);
    alerts.reload();
  });

  return (
    <StepScreen
      title={t('m.profile.securityAlerts')}
      steps={0}
      current={0}
      panelTop={40}
      gap={16}
      onBack={back}
      onRefresh={alerts.reload}
      refreshing={alerts.loading && alerts.data !== undefined}>
      {secured ? (
        <Pressable onPress={() => router.push('/profile/password')} accessibilityRole="link">
          <Panel tone="amber" icon="key-outline">
            {t('m.profile.alertSecured')}
          </Panel>
        </Pressable>
      ) : null}
      <QueryView query={alerts}>
        {(list) => {
          const open = list.filter((alert) => alert.answer === null);
          const answered = list.filter((alert) => alert.answer !== null);
          return (
            <>
              {open.map((alert) => (
                <OpenAlert key={alert.id} alert={alert} busy={answer.busy} onAnswer={(reply) => void answer.run(alert.id, reply)} />
              ))}
              {answered.length > 0 ? (
                <>
                  <SectionTitle>{t('m.profile.alertHistory')}</SectionTitle>
                  <Card style={styles.history}>
                    {answered.map((alert, index) => (
                      <Fragment key={alert.id}>
                        {index > 0 ? <Divider /> : null}
                        <AnsweredAlert alert={alert} />
                      </Fragment>
                    ))}
                  </Card>
                </>
              ) : null}
              {list.length === 0 ? (
                <Label size={15} color={colors.textMuted}>
                  {t('m.profile.noAlerts')}
                </Label>
              ) : null}
            </>
          );
        }}
      </QueryView>
      {answer.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, answer.error)}
        </Label>
      ) : null}
      <Panel tone="grey">{t('m.profile.neverAskPassword')}</Panel>
    </StepScreen>
  );
}

/** M50's pink card: "Needs your answer" and the time, the 22 px title, where it came from, and the two answers. */
function OpenAlert({ alert, busy, onAnswer }: { alert: SecurityAlert; busy: boolean; onAnswer: (reply: SecurityAlertAnswer) => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const signals = alert.signals.map((signal) => t(`m.profile.alertSignal_${signal}`, { defaultValue: signal }));
  return (
    <View style={styles.open}>
      <View style={styles.openHead}>
        <Label size={13} weight={700} color={colors.primary} style={styles.flex}>
          {t('m.profile.needsAnswer')}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {formatDateTime(alert.createdAt, language)}
        </Label>
      </View>
      <Label size={22} weight={700} header>
        {t(`m.profile.alertKind_${alert.kind}`)}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {[deviceName(t, alert.deviceLabel), ...signals, t('m.profile.alertQuestion')].join(' · ')}
      </Label>
      <View style={styles.answers}>
        <Pressable
          onPress={() => onAnswer('it_was_me')}
          disabled={busy}
          accessibilityRole="button"
          style={({ pressed }) => [styles.answer, styles.answerYes, (busy || pressed) && styles.pressed]}>
          <Label size={15} weight={700} color={colors.onPrimary} align="center">
            {t('m.profile.alertItWasMe')}
          </Label>
        </Pressable>
        <Pressable
          onPress={() => onAnswer('not_me')}
          disabled={busy}
          accessibilityRole="button"
          style={({ pressed }) => [styles.answer, styles.answerNo, (busy || pressed) && styles.pressed]}>
          <Label size={15} weight={700} align="center">
            {t('m.profile.alertNotMe')}
          </Label>
        </Pressable>
      </View>
    </View>
  );
}

/** A history row: a tinted tile, the alert and its date, and the answer as a pill. */
function AnsweredAlert({ alert }: { alert: SecurityAlert }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const mine = alert.answer === 'it_was_me';
  return (
    <View style={styles.row}>
      <View style={[styles.tile, { backgroundColor: mine ? colors.successBackground : homeColors.shortcutAmber }]} accessible={false}>
        <Ionicons name={mine ? 'checkmark-circle-outline' : 'warning-outline'} size={px(20)} color={mine ? colors.successText : identityColors.amberText} />
      </View>
      <View style={styles.flex}>
        <Label size={15} weight={500} color={identityColors.black}>
          {t(`m.profile.alertKind_${alert.kind}`)}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {[formatDate(alert.createdAt, language), deviceName(t, alert.deviceLabel)].join(' · ')}
        </Label>
      </View>
      <Pill tone={mine ? 'green' : 'red'} label={mine ? t('m.profile.answerOk') : t('m.profile.answerSecured')} />
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  open: {
    gap: 6,
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 18,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: identityColors.dropZoneSoftEdge,
    backgroundColor: homeColors.updateTile,
  },
  openHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  answers: { flexDirection: 'row', gap: 11, marginTop: 10 },
  answer: { flex: 1, minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  answerYes: { backgroundColor: colors.primary },
  answerNo: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  history: { paddingHorizontal: 10, paddingVertical: 10, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 55 },
  tile: { width: 39, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
