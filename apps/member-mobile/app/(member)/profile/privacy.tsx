import type { EffectiveGovernancePolicy } from '@my-people/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, homeColors, identityColors } from '@my-people/design-tokens/mobile';
import { figmaStyles, useApiAction, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { Label, PlainButton } from '@/features/identity/parts';
import { SectionTitle, SettingsCard } from '@/features/profile/parts';
import { ClosureRequest } from '@/features/profile/requests';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** "volunteer_contact" → "Volunteer contact": a consent's key as a title when it has no other name. */
function keyTitle(key: string): string {
  const words = key.replace(/[_-]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * P06 Privacy and account: a switch for each optional consent the team has published (such as volunteer
 * contact or event photos), what we keep and why, and the request to close the account. Closing is a
 * request reviewed by the data protection officer, confirmed with a code and the password, never immediate.
 */
export default function PrivacyScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const policies = useApiQuery(() => api().listMyGovernancePolicies(), [language]);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/profile'));
  const [closing, setClosing] = useState(false);

  const optional = (policies.data ?? []).filter((policy) => policy.policyType === 'optional_consent');

  return (
    <StepScreen title={t('m.profile.privacyAccount')} steps={0} current={0} panelTop={47} gap={14} onBack={back} onRefresh={policies.reload}>
      {optional.length > 0 ? (
        <>
          <SectionTitle>{t('m.profile.yourChoices')}</SectionTitle>
          <ConsentSwitches items={optional} reload={policies.reload} />
        </>
      ) : null}

      <SectionTitle>{t('m.profile.whatWeKeep')}</SectionTitle>
      <SettingsCard
        rows={[
          { icon: 'time-outline', title: t('m.profile.retentionPeriods'), detail: t('m.profile.retentionHint'), onPress: () => router.push('/profile/data') },
          { icon: 'download-outline', title: t('m.profile.requestCopy'), onPress: () => router.push('/profile/data') },
          { icon: 'document-text-outline', title: t('m.profile.privacyNotice'), onPress: () => router.push('/profile/consents') },
        ]}
      />

      <View style={styles.close}>
        <Label size={15} weight={700} color={identityColors.sectionLabel} header>
          {t('m.profile.closeAccount')}
        </Label>
        <Label size={13} color={colors.textMuted}>
          {t('m.profile.closeAccountHint')}
        </Label>
        {closing ? (
          <ClosureRequest startOpen onSent={() => undefined} onCancel={() => setClosing(false)} />
        ) : (
          <View style={styles.closeButton}>
            <PlainButton label={t('m.profile.requestAccountClosure')} color={colors.text} onPress={() => setClosing(true)} />
          </View>
        )}
      </View>
    </StepScreen>
  );
}

/** One switch per optional consent: on records "granted", off records "withdrawn" (FR-GOV consent history). */
function ConsentSwitches({ items, reload }: { items: EffectiveGovernancePolicy[]; reload: () => void }) {
  const { t } = useTranslation();
  const record = useApiAction(async (policy: EffectiveGovernancePolicy, granted: boolean) => {
    await api().recordGovernanceConsent(policy.id, { action: granted ? 'granted' : 'withdrawn', legalBasis: 'consent' });
    reload();
  });
  return (
    <>
      <SettingsCard
        rows={items.map((policy) => ({
          title: keyTitle(policy.policyKey),
          detail: t('m.profile.policyVersion', { version: policy.version }),
          toggle: { value: policy.myAction === 'granted', onChange: (value: boolean) => void record.run(policy, value), disabled: record.busy },
        }))}
      />
      {record.error ? (
        <Label size={13} weight={500} color={colors.error}>
          {errorMessage(t, record.error)}
        </Label>
      ) : null}
    </>
  );
}

const styles = figmaStyles({
  close: {
    marginTop: 4,
    gap: 8,
    padding: 11,
    paddingTop: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: identityColors.dropZoneSoftEdge,
    backgroundColor: homeColors.updateTile,
  },
  closeButton: { marginTop: 6, borderWidth: 1, borderColor: colors.border, borderRadius: 12, overflow: 'hidden' },
});
