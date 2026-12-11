import Ionicons from '@expo/vector-icons/Ionicons';
import type { SignedInSession } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { confirmAction, figmaStyles, formatDate, px, useApiAction, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { StepScreen } from '@/components/StepScreen';
import { Card, Divider, Label, Panel, Pill, PlainButton, SoftButton } from '@/features/identity/parts';
import { SectionTitle } from '@/features/profile/parts';
import { deviceName } from '@/features/profile/deviceName';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** A browser session shows a globe, an app session a phone, as M49 draws them. */
function deviceIcon(label: string) {
  return / browser$/.test(label.trim()) ? 'globe-outline' : 'phone-portrait-outline';
}

/**
 * M49 Devices and sessions: this device, every other signed-in device with its own Sign out
 * (FR-AUTH-020, 021), a reminder to change the password for a device you do not know, and signing out
 * all other devices. Each sign-out asks first. Figma's approximate places are not shown: sessions keep none.
 */
export default function DevicesScreen() {
  const { t } = useTranslation();
  const sessions = useApiQuery(() => api().listMySessions());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile/settings'));
  const revoke = useApiAction(async (id: string) => {
    await api().revokeSession(id);
    sessions.reload();
  });
  const revokeOthers = useApiAction(async () => {
    await api().revokeOtherSessions();
    sessions.reload();
  });
  const others = (sessions.data ?? []).filter((session) => !session.current);

  const confirmRevoke = async (session: SignedInSession) => {
    const device = deviceName(t, session.deviceLabel);
    const ok = await confirmAction({
      title: t('m.profile.signOutDevice'),
      message: t('m.profile.revokeDeviceExplain', { device }),
      confirmLabel: t('m.profile.signOutDevice'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (ok) void revoke.run(session.id);
  };
  const confirmOthers = async () => {
    const ok = await confirmAction({
      title: t('m.profile.signOutOthers'),
      message: t('m.profile.revokeOthersExplain'),
      confirmLabel: t('m.profile.signOutOthers'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (ok) void revokeOthers.run();
  };
  const failed = revoke.error ?? revokeOthers.error;

  return (
    <StepScreen
      title={t('m.profile.devicesSessions')}
      steps={0}
      current={0}
      panelTop={60}
      gap={12}
      onBack={back}
      onRefresh={sessions.reload}
      refreshing={sessions.loading && sessions.data !== undefined}
      footer={
        others.length > 0 ? (
          <SoftButton label={t('m.profile.signOutOthers')} icon="log-out-outline" disabled={revokeOthers.busy} onPress={() => void confirmOthers()} />
        ) : undefined
      }>
      <QueryView query={sessions}>
        {(list) => {
          const current = list.find((session) => session.current);
          const rest = list.filter((session) => !session.current);
          return (
            <>
              {current ? (
                <>
                  <SectionTitle>{t('m.profile.thisDevice')}</SectionTitle>
                  <Card style={[styles.card, styles.currentCard]}>
                    <DeviceRow session={current} right={<Pill tone="green" label={t('m.profile.currentDevice')} />} />
                  </Card>
                </>
              ) : null}
              {rest.length > 0 ? (
                <>
                  <SectionTitle>{t('m.profile.otherSessions')}</SectionTitle>
                  <Card style={styles.card}>
                    {rest.map((session, index) => (
                      <Fragment key={session.id}>
                        {index > 0 ? <Divider /> : null}
                        <DeviceRow
                          session={session}
                          right={
                            <Pressable
                              onPress={() => void confirmRevoke(session)}
                              disabled={revoke.busy}
                              accessibilityRole="button"
                              accessibilityLabel={`${t('m.profile.signOutDevice')}: ${deviceName(t, session.deviceLabel)}`}
                              style={({ pressed }) => [styles.signOut, pressed && styles.pressed, revoke.busy && styles.off]}>
                              {revoke.busy ? (
                                <ActivityIndicator size="small" color={colors.primary} />
                              ) : (
                                <Label size={13} weight={700}>
                                  {t('m.profile.signOutDevice')}
                                </Label>
                              )}
                            </Pressable>
                          }
                        />
                      </Fragment>
                    ))}
                  </Card>
                </>
              ) : null}
            </>
          );
        }}
      </QueryView>
      {failed ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, failed)}
        </Label>
      ) : null}
      <Panel tone="amber">{t('m.profile.unknownDevice')}</Panel>
      <PlainButton label={t('m.profile.changePassword')} color={colors.text} onPress={() => router.push('/profile/password')} />
    </StepScreen>
  );
}

function DeviceRow({ session, right }: { session: SignedInSession; right: ReactNode }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const name = deviceName(t, session.deviceLabel);
  return (
    <View style={styles.row}>
      <View style={[styles.tile, session.current && styles.tileCurrent]} accessible={false}>
        <Ionicons name={deviceIcon(session.deviceLabel)} size={px(24)} color={session.current ? colors.onPrimary : identityColors.black} />
      </View>
      <View style={styles.flex}>
        <Label size={15} weight={700}>
          {name}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {session.current ? t('m.profile.activeNow') : t('m.profile.lastUsed', { time: formatDate(session.lastSeenAt, language) })}
        </Label>
      </View>
      {right}
    </View>
  );
}

const styles = figmaStyles({
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
  off: { opacity: 0.5 },
  card: { paddingHorizontal: 10, paddingVertical: 10, gap: 10 },
  currentCard: { borderColor: colors.primary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 58 },
  tile: { width: 47, height: 57, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceVariant },
  tileCurrent: { backgroundColor: colors.primary },
  signOut: {
    minWidth: 74,
    height: 39,
    paddingHorizontal: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
});
