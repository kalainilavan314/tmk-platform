import type { PromiseStatus, PromiseUpdateItem } from '@my-people/api-client';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { formatDate, useLanguage, useLocalized } from '@my-people/mobile-ui';

import { TickTimeline, type TimelineStep } from '@/components/TickTimeline';
import { Label } from '@/features/identity/parts';

/**
 * M19's progress record: every dated update, oldest first, the newest marked as where the promise
 * stands unless it is completed or withdrawn. A correction is its own entry naming what it corrects,
 * and the update it corrects stays visible as it was (FR-PRM-005).
 */
export function PromiseUpdates({ updates, status }: { updates: PromiseUpdateItem[]; status: PromiseStatus }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const localized = useLocalized();
  if (updates.length === 0) {
    return (
      <Label size={13} color={colors.textMuted}>
        {t('m.promises.noUpdates')}
      </Label>
    );
  }
  const sorted = [...updates].sort((a, b) => (a.decidedAt ?? a.createdAt).localeCompare(b.decidedAt ?? b.createdAt));
  const finished = status === 'completed' || status === 'withdrawn';
  const steps: TimelineStep[] = sorted.map((update, index) => {
    const note = localized(update.noteEn, update.noteTa);
    const parts = [
      formatDate(update.decidedAt ?? update.createdAt, language),
      update.newStatus ? t(`m.promises.status_${update.newStatus}`) : null,
      update.evidenceRefs.length > 0 ? `${t('m.promises.evidence')}: ${update.evidenceRefs.join(', ')}` : null,
    ];
    const last = index === sorted.length - 1;
    return {
      title: update.correctsId ? `${t('m.promises.correction')}: ${note}` : note,
      detail: parts.filter(Boolean).join(' · '),
      done: !last || finished,
      mark: last && !finished ? 'current' : undefined,
    };
  });
  return <TickTimeline steps={steps} />;
}
