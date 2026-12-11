import type { EffectiveGovernancePolicy } from '@my-people/api-client';
import { useTranslation } from 'react-i18next';

import { AppText, Button, Notice, Screen, SurfaceCard, useApiAction, useApiQuery, useLanguage } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { api } from '@/lib/api';

/** P06's "Privacy notice and consents": each current policy, its version, and the member's recorded choice. */
export default function ConsentsScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const policies = useApiQuery(() => api().listMyGovernancePolicies(), [language]);
  return (
    <Screen edges={['bottom']} maxContentWidth={720} onRefresh={policies.reload} refreshing={policies.loading && policies.data !== undefined}>
      <QueryView query={policies}>
        {(data) =>
          data.length === 0 ? (
            <AppText step="secondary" tone="muted">
              {t('m.profile.noPolicies')}
            </AppText>
          ) : (
            <PolicyChoices items={data} reload={policies.reload} />
          )
        }
      </QueryView>
    </Screen>
  );
}

function PolicyChoices({ items, reload }: { items: EffectiveGovernancePolicy[]; reload: () => void }) {
  const { t } = useTranslation();
  const action = useApiAction(async (policy: EffectiveGovernancePolicy, next: 'acknowledged' | 'granted' | 'withdrawn') => {
    await api().recordGovernanceConsent(policy.id, {
      action: next,
      legalBasis: policy.policyType === 'optional_consent' ? 'consent' : 'legal_notice_acknowledgement',
    });
    reload();
  });
  if (items.length === 0) return null;
  return <>
    {items.map((policy) => {
      const optional = policy.policyType === 'optional_consent';
      const active = optional ? policy.myAction === 'granted' : policy.myAction === 'acknowledged';
      return <SurfaceCard key={policy.id}>
        <AppText step="section">{policy.policyKey}</AppText>
        <AppText step="caption" tone="muted">{t('m.profile.policyVersion', { version: policy.version })}</AppText>
        <AppText step="body" tone="secondary">{policy.contentText}</AppText>
        <Notice tone={active ? 'success' : 'warning'}>
          {active ? t('m.profile.policyCurrent') : t('m.profile.policyActionNeeded')}
        </Notice>
        {optional ? <Button
          label={active ? t('m.profile.withdrawConsent') : t('m.profile.giveConsent')}
          variant={active ? 'secondary' : 'primary'}
          busy={action.busy}
          onPress={() => void action.run(policy, active ? 'withdrawn' : 'granted')}
        /> : !active ? <Button
          label={t('m.profile.acknowledgePolicy')}
          busy={action.busy}
          onPress={() => void action.run(policy, 'acknowledged')}
        /> : null}
      </SurfaceCard>;
    })}
    {action.error ? <Notice tone="error">{t('m.errors.unknown')}</Notice> : null}
  </>;
}
