import type { BudgetReceiptCheck } from '@my-people/api-client';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { figmaStyles, useApiAction } from '@my-people/mobile-ui';

import { Panel, PlainButton } from '@/features/identity/parts';
import { FigmaField, SectionTitle } from '@/features/profile/parts';
import { errorMessage } from '@/lib/errors';
import { api } from '@/lib/api';

/**
 * FR-PBG-005: a receipt code confirms a ballot is in the counted chain (and, later, that the
 * totals were certified) without ever showing the choice.
 */
export function ReceiptCheck({ cycleId, initialCode }: { cycleId: string; initialCode?: string | null }) {
  const { t } = useTranslation();
  const [code, setCode] = useState(initialCode ?? '');
  const [answer, setAnswer] = useState<BudgetReceiptCheck | null>(null);
  const check = useApiAction(async () => {
    setAnswer(null);
    const found = await api().checkBudgetReceipt(cycleId, code.trim());
    setAnswer(found);
  });
  const cleaned = code.replace(/[^A-Za-z0-9]/g, '');
  let result = t('m.budgeting.checkNotFound');
  if (answer?.counted) result = t('m.budgeting.checkCounted');
  if (answer?.certified) result = t('m.budgeting.checkCertified');
  return (
    <View style={styles.section}>
      <SectionTitle>{t('m.budgeting.checkTitle')}</SectionTitle>
      <FigmaField
        label={t('m.budgeting.checkLabel')}
        value={code}
        onChangeText={(value) => {
          setCode(value);
          setAnswer(null);
        }}
        placeholder={t('m.budgeting.checkHint')}
        autoCapitalize="characters"
        maxLength={40}
      />
      {check.error ? <Panel tone="amber">{errorMessage(t, check.error, 'budgeting')}</Panel> : null}
      {answer ? <Panel tone={answer.counted ? 'info' : 'amber'}>{result}</Panel> : null}
      <PlainButton
        label={check.busy ? t('m.common.saving') : t('m.budgeting.check')}
        icon="shield-checkmark-outline"
        onPress={() => (cleaned.length === 16 && !check.busy ? void check.run() : undefined)}
      />
    </View>
  );
}

const styles = figmaStyles({ section: { gap: 12 } });
