import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { identityColors } from '@my-people/design-tokens/mobile';
import { SegmentedControl } from '@my-people/mobile-ui';

import { StepScreen } from '@/components/StepScreen';
import { Label, Panel } from '@/features/identity/parts';

import { AssistedRecoveryForm } from './AssistedRecoveryForm';
import { RecoveryCodeForm } from './RecoveryCodeForm';

export type RecoveryTab = 'code' | 'assisted';

/**
 * A16 as the owner's Figma draws it: "Get back into your account", a switch between the recovery code
 * and assisted recovery, the form, the "No code? Get help" card, and the amber reminder that the team
 * never asks for a password or SMS code.
 */
export function RecoverAccess({ initialTab }: { initialTab: RecoveryTab }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<RecoveryTab>(initialTab);
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/sign-in');
  };

  return (
    <StepScreen title={t('m.recover.title')} subtitle={t('m.recover.headerLine')} steps={0} current={0} panelTop={40} gap={16} onBack={back}>
      <Label size={26} weight={700} header>
        {t('m.recover.heading')}
      </Label>
      <SegmentedControl
        label={t('m.recover.heading')}
        selected={tab}
        onSelect={setTab}
        options={[
          { key: 'code', label: t('m.recover.tabCode') },
          { key: 'assisted', label: t('m.recover.tabAssisted') },
        ]}
      />
      {tab === 'code' ? <RecoveryCodeForm onAssisted={() => setTab('assisted')} /> : <AssistedRecoveryForm />}
      <Panel tone="amber">
        <Label size={13} weight={700} color={identityColors.amberText}>
          {t('m.recover.neverAsk')}
        </Label>
      </Panel>
    </StepScreen>
  );
}
