import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Label, RedButton } from '@/features/identity/parts';
import { FigmaField } from '@/features/profile/parts';
import { colors } from '@my-people/design-tokens/mobile';

// The API reads the code out of whatever is pasted (a code, with or without dashes, or a check link).
const INPUT_MAX = 500;

/** M48: a check code or a check link to check against the signed records (FR-AUT-005). */
export function CheckForm({ onCheck, initial = '' }: { onCheck: (code: string) => void; initial?: string }) {
  const { t } = useTranslation();
  const [value, setValue] = useState(initial);
  const [showError, setShowError] = useState(false);
  const submit = () => {
    if (!value.trim()) {
      setShowError(true);
      return;
    }
    setShowError(false);
    onCheck(value.trim());
  };

  return (
    <>
      <Label size={13} color={colors.textMuted}>
        {t('m.official.checkIntro')}
      </Label>
      <FigmaField
        label={t('m.official.checkLabel')}
        placeholder={t('m.official.checkHint')}
        value={value}
        autoCapitalize="characters"
        maxLength={INPUT_MAX}
        onChangeText={setValue}
        error={showError ? t('m.official.checkRequired') : null}
      />
      <RedButton label={t('m.official.check')} icon="search" onPress={submit} />
    </>
  );
}
