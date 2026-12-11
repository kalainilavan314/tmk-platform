import type { DisasterAlert } from '@my-people/api-client';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDateTime, formatTime, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { Card, Label, Pill } from '@/features/identity/parts';

import { ALERT_STATE_PILL, SEVERITY_PILL } from './labels';

function openAlert(alert: DisasterAlert) {
  router.push({ pathname: '/alerts/[id]', params: { id: alert.id } });
}

function useAlertWords(alert: DisasterAlert) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  return {
    title: localized(alert.titleEn, alert.titleTa),
    severity: t(`m.safety.severity_${alert.severity}`),
    hazard: t(`m.safety.hazard_${alert.hazard}`),
    source: t('m.safety.fromSource', {
      source: localized(alert.sourceNameEn, alert.sourceNameTa),
      time: formatDateTime(alert.sourceIssuedAt, language),
    }),
    until:
      alert.state === 'withdrawn'
        ? t('m.safety.withdrawnShort')
        : t(alert.state === 'current' ? 'm.safety.until' : 'm.safety.ended', { time: formatDateTime(alert.sourceEndsAt, language) }),
  };
}

/**
 * One relayed warning in M35: how serious, what hazard, the official source and its issue time (FR-DIS-001),
 * until when, and a flag when nobody has re-checked the source for 6 hours (FR-DIS-008). Opens the alert.
 */
export function AlertCard({ alert, showState = false }: { alert: DisasterAlert; showState?: boolean }) {
  const { t } = useTranslation();
  const words = useAlertWords(alert);
  return (
    <Pressable
      onPress={() => openAlert(alert)}
      accessibilityRole="button"
      accessibilityLabel={`${words.severity}. ${words.hazard}. ${words.title}. ${words.source}. ${words.until}`}
      accessibilityHint={t('m.safety.opensAlert')}
      style={({ pressed }) => pressed && styles.pressed}>
      <Card style={styles.card}>
        <View style={styles.tags}>
          <Pill tone={SEVERITY_PILL[alert.severity]} label={words.severity} />
          <Pill tone="grey" label={words.hazard} />
          {showState ? <Pill tone={ALERT_STATE_PILL[alert.state]} label={t(`m.safety.state_${alert.state}`)} /> : null}
        </View>
        <Label size={15} weight={700}>
          {words.title}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {`${words.source} · ${words.until}`}
        </Label>
        {alert.stale ? (
          <Label size={13} weight={600} color={identityColors.amberText}>
            {t('m.safety.staleShort')}
          </Label>
        ) : null}
      </Card>
    </Pressable>
  );
}

/**
 * M35's dark red card for the newest current warning: severity and hazard, the source's issue time, the
 * title, the source, and a gold "What to do" button that opens the full warning.
 */
export function AlertHero({ alert }: { alert: DisasterAlert }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const words = useAlertWords(alert);
  return (
    <View style={styles.hero}>
      <View style={styles.heroTop}>
        <View style={styles.heroPill}>
          <Label size={13} weight={700} color={identityColors.amberText}>
            {`${words.severity} · ${words.hazard}`}
          </Label>
        </View>
        <Label size={13} weight={700} color={colors.onPrimary}>
          {formatTime(alert.sourceIssuedAt, language)}
        </Label>
      </View>
      <Label size={22} weight={700} color={colors.onPrimary} header>
        {words.title}
      </Label>
      <Label size={13} color={colors.onPrimary}>
        {`${words.source}. ${words.until}`}
      </Label>
      {alert.stale ? (
        <Label size={13} weight={700} color={colors.onPrimary}>
          {t('m.safety.staleShort')}
        </Label>
      ) : null}
      <Pressable
        onPress={() => openAlert(alert)}
        accessibilityRole="button"
        accessibilityHint={t('m.safety.opensAlert')}
        style={({ pressed }) => [styles.whatToDo, pressed && styles.pressed]}>
        <Label size={15} weight={700} color={identityColors.black}>
          {t('m.safety.whatToDo')}
        </Label>
      </Pressable>
    </View>
  );
}

const styles = figmaStyles({
  card: { paddingHorizontal: 14, paddingVertical: 14, gap: 6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pressed: { opacity: 0.85 },
  hero: { borderRadius: 15, backgroundColor: colors.primaryDark, paddingHorizontal: 15, paddingTop: 21, paddingBottom: 20, gap: 8 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heroPill: { borderRadius: 12, backgroundColor: identityColors.amberPanel, paddingHorizontal: 10, paddingVertical: 4 },
  whatToDo: {
    marginTop: 6,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.actionGold,
  },
});
