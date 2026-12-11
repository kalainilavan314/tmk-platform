import type { PromiseKind, PromiseStatus } from '@my-people/api-client';
import { useTranslation } from 'react-i18next';

import { Pill } from '@/features/identity/parts';

import { STATUS_PILL } from './labels';

/** A promise's status in words and colour, never colour alone; "Completed" carries a tick, as M18 draws "Kept". */
export function PromiseStatusTag({ status }: { status: PromiseStatus }) {
  const { t } = useTranslation();
  return <Pill tone={STATUS_PILL[status]} label={t(`m.promises.status_${status}`)} tick={status === 'completed'} />;
}

/** "Party commitment" or "Government responsibility", shown on every promise (FR-PRM-004). */
export function PromiseKindTag({ kind }: { kind: PromiseKind }) {
  const { t } = useTranslation();
  return <Pill tone="grey" label={t(`m.promises.kind_${kind}`)} />;
}
