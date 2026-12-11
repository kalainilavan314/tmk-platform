import { useTranslation } from 'react-i18next';

import { identityColors } from '@my-people/design-tokens/mobile';

import { Label, Panel } from '@/features/identity/parts';

/** FR-DIS-003, OS-14: on every alert and on M36, in the member's language, with or without a connection. */
export function NotDispatchNotice() {
  const { t } = useTranslation();
  return (
    <Panel tone="amber">
      <Label size={13} color={identityColors.amberText}>
        <Label size={13} weight={700} color={identityColors.amberText}>
          {t('m.safety.notDispatchTitle')}
        </Label>
        {`. ${t('m.safety.notDispatchBody')}`}
      </Label>
    </Panel>
  );
}
