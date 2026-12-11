import type { GuideReport, GuideReportReason } from '@my-people/api-client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { colors } from '@my-people/design-tokens/mobile';
import { figmaStyles, formatDate, useApiAction, useLanguage } from '@my-people/mobile-ui';

import { Card, Label, Panel, RedButton, TextAction } from '@/features/identity/parts';
import { FigmaField, FigmaSelect } from '@/features/profile/parts';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

import { REPORT_NOTE_MAX, REPORT_REASONS } from './labels';

/**
 * FR-LIV-006: report an entry that looks outdated. The editors get it with the entry's link; the
 * reporter's name is never shown to them. One open report per person and entry.
 */
export function ReportOutdated({
  entryId,
  openReport,
  onReported,
}: {
  entryId: string;
  openReport: GuideReport | null;
  onReported: () => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<GuideReportReason | null>(null);
  const [note, setNote] = useState('');
  const [showError, setShowError] = useState(false);
  const send = useApiAction(async () => {
    if (!reason) return;
    await api().reportGuideEntry(entryId, reason, note.trim() || undefined);
    setOpen(false);
    setNote('');
    setReason(null);
    onReported();
  });

  if (openReport) {
    return (
      <Panel tone="info" icon="checkmark-circle-outline">
        {`${t('m.livelihood.reportedTitle')}. ${t('m.livelihood.reportedBody', { date: formatDate(openReport.createdAt, language) })}`}
      </Panel>
    );
  }
  if (!open) return <TextAction label={t('m.livelihood.reportOutdated')} align="center" onPress={() => setOpen(true)} />;

  return (
    <Card style={styles.card}>
      <Label size={15} weight={700} header>
        {t('m.livelihood.reportTitle')}
      </Label>
      <Label size={13} color={colors.textMuted}>
        {t('m.livelihood.reportIntro')}
      </Label>
      <FigmaSelect
        label={t('m.livelihood.reportReason')}
        placeholder={t('m.livelihood.chooseReason')}
        selected={reason}
        options={REPORT_REASONS.map((key) => ({ key, label: t(`m.livelihood.reason_${key}`) }))}
        onSelect={setReason}
        error={showError && !reason ? t('m.livelihood.reasonRequired') : null}
      />
      <FigmaField
        label={t('m.livelihood.reportNote')}
        placeholder={t('m.livelihood.reportNoteHint')}
        value={note}
        multiline
        maxLength={REPORT_NOTE_MAX}
        onChangeText={setNote}
      />
      {send.error ? <Panel tone="amber">{errorMessage(t, send.error, 'livelihood')}</Panel> : null}
      <RedButton
        label={t('m.livelihood.sendReport')}
        busy={send.busy}
        busyLabel={t('m.common.sending')}
        onPress={() => {
          if (!reason) {
            setShowError(true);
            return;
          }
          void send.run();
        }}
      />
      <TextAction label={t('m.common.cancel')} align="center" onPress={() => setOpen(false)} />
    </Card>
  );
}

const styles = figmaStyles({ card: { paddingHorizontal: 14, paddingVertical: 14, gap: 12 } });
