import { ApiError, type IssueReportingOptions } from '@my-people/api-client';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import { Button, Notice, useApiAction, useApiQuery, useLocalized, useMember } from '@my-people/mobile-ui';

import { FieldError } from '@/components/FieldError';
import { StepScreen } from '@/components/StepScreen';
import { Divider, Label, TickRow } from '@/features/identity/parts';
import { resetDraft, updateDraft, useIssueDraft, type IssueDraft } from '@/features/issues/draft';
import { photoUri, readPhoto } from '@/features/issues/draftPhotos';
import { draftProblems } from '@/features/issues/draftProblems';
import { DraftPhotoError, issueErrorMessage } from '@/features/issues/issueErrors';
import { IssuesQueryView } from '@/features/issues/IssuesQueryView';
import { ReportingLocked } from '@/features/issues/ReportingLocked';
import { reportTitle } from '@/features/issues/reportTitle';
import { VisibilityChoice } from '@/features/issues/VisibilityChoice';
import { api } from '@/lib/api';
import { noAnswer } from '@/lib/errors';

/** "Edit" returns to the form underneath, or opens it when this screen was reached directly. */
function editReport() {
  if (router.canGoBack()) router.back();
  else router.replace('/issues/report');
}

/**
 * H08 Review report, exactly as Figma draws it: the photo (Figma's coral block when there is none),
 * the Details card with Edit, Who can see this?, the "true as far as I know" tick, and Send report
 * fixed at the bottom. The case title the team sees is made from the description (reportTitle). Photos not yet
 * on the server go first and their ids are kept in the draft, so a retry never sends one twice; the
 * report itself carries the draft's reference, so a retry never makes a second case (FR-RPT-013).
 * A failed send keeps the draft on the device.
 */
export default function ReviewIssueScreen() {
  const { t } = useTranslation();
  const member = useMember();
  const options = useApiQuery(() => api().getIssueReportingOptions());
  const { draft } = useIssueDraft(member.id);
  // What was sent stays on screen while the receipt opens; the stored draft is already cleared.
  const [sent, setSent] = useState<IssueDraft | null>(null);
  const [photoProgress, setPhotoProgress] = useState<{ number: number; total: number } | null>(null);
  const [declared, setDeclared] = useState(false);
  const [askDeclare, setAskDeclare] = useState(false);

  const send = useApiAction(async (report: IssueDraft) => {
    const photoIds: string[] = [];
    try {
      for (const [index, photo] of report.photos.entries()) {
        if (photo.photoId) {
          photoIds.push(photo.photoId);
          continue;
        }
        setPhotoProgress({ number: index + 1, total: report.photos.length });
        const saved = await api().uploadIssuePhoto(await readPhoto(photo.key), 'image/jpeg');
        updateDraft((current) => ({
          ...current,
          photos: current.photos.map((kept) => (kept.key === photo.key ? { ...kept, photoId: saved.id } : kept)),
        }));
        photoIds.push(saved.id);
      }
    } finally {
      setPhotoProgress(null);
    }

    let issueId: string;
    try {
      const issue = await api().submitIssueReport({
        clientReference: report.clientReference,
        category: report.category ?? 'other',
        title: reportTitle(report.description),
        description: report.description.trim(),
        locationKind: report.locationKind,
        locationText: report.locationKind === 'my_gn' ? null : report.locationText.trim(),
        visibility: report.visibility,
        photoIds,
      });
      issueId = issue.id;
    } catch (error) {
      // Photos the server held for a day expire; upload them again on the next try.
      if (error instanceof ApiError && error.problems.includes('photo_not_found')) {
        updateDraft((current) => ({ ...current, photos: current.photos.map((photo) => ({ ...photo, photoId: null })) }));
      }
      throw error;
    }

    setSent(report);
    resetDraft();
    // The form under this screen closes too, so Back from the receipt leads where the member began.
    router.dismissTo('/issues/report');
    router.replace({ pathname: '/issues/[id]', params: { id: issueId } });
  });

  const shown = sent ?? draft;
  const ready =
    options.data?.allowed && shown && (sent !== null || draftProblems(shown, options.data.descriptionMin).length === 0);
  const busyLabel = photoProgress ? t('m.issues.sendingPhoto', photoProgress) : t('m.issues.sendingReport');
  const submit = () => {
    if (!declared) {
      setAskDeclare(true);
      return;
    }
    if (draft) void send.run(draft);
  };

  return (
    <StepScreen
      title={t('m.issues.reviewTitle')}
      subtitle={t('m.issues.reviewSubtitle')}
      steps={0}
      current={0}
      panelTop={46}
      gap={16}
      onBack={editReport}
      footer={
        ready ? (
          <Button label={t('m.issues.sendReport')} icon="send-outline" busy={send.busy || sent !== null} busyLabel={busyLabel} onPress={submit} />
        ) : undefined
      }>
      <IssuesQueryView query={options}>
        {(data) => {
          if (!data.allowed) return <ReportingLocked reason={data.reason} />;
          if (!shown) {
            return (
              <View style={styles.loading} accessibilityRole="progressbar" accessibilityLabel={t('m.common.loading')}>
                <ActivityIndicator color={colors.primary} />
              </View>
            );
          }
          if (!ready) {
            return (
              <Notice tone="warning" title={t('m.issues.notReadyTitle')}>
                {t('m.issues.notReadyBody')}
              </Notice>
            );
          }
          return (
            <ReviewBody
              report={shown}
              options={data}
              locked={send.busy || sent !== null}
              declared={declared}
              onDeclare={(value) => {
                setDeclared(value);
                if (value) setAskDeclare(false);
              }}
              askDeclare={askDeclare}
              error={send.error}
            />
          );
        }}
      </IssuesQueryView>
    </StepScreen>
  );
}

type BodyProps = {
  report: IssueDraft;
  options: IssueReportingOptions;
  locked: boolean;
  declared: boolean;
  onDeclare: (value: boolean) => void;
  askDeclare: boolean;
  error: unknown;
};

function ReviewBody({ report, options, locked, declared, onDeclare, askDeclare, error }: BodyProps) {
  const { t } = useTranslation();
  const cover = report.photos[0] ? photoUri(report.photos[0].key) : null;
  // A photo this device could not read is not a connection problem.
  const offline = error !== null && error !== undefined && !(error instanceof DraftPhotoError) && noAnswer(error);

  return (
    <>
      {cover ? (
        <Image source={{ uri: cover }} style={styles.cover} resizeMode="cover" accessibilityLabel={t('m.issues.photoLabel', { number: 1 })} />
      ) : (
        <View style={[styles.cover, styles.noCover]} />
      )}

      <View style={styles.middle}>
        <DetailsCard report={report} options={options} locked={locked} />
        <View style={styles.block}>
          <Label size={15} weight={700} color={identityColors.black} header>
            {t('m.issues.visibility')}
          </Label>
          <VisibilityChoice
            value={report.visibility}
            disabled={locked}
            onChange={(visibility) => updateDraft((current) => ({ ...current, visibility }))}
          />
        </View>
      </View>

      <View style={styles.declare}>
        <TickRow checked={declared} onChange={onDeclare} disabled={locked} label={t('m.issues.trueDeclaration')} />
        {askDeclare ? <FieldError text={t('m.issues.trueDeclarationError')} /> : null}
      </View>

      {error ? (
        offline ? (
          <Notice tone="warning">{t('m.issues.notSentOffline')}</Notice>
        ) : (
          <Notice tone="error">{`${issueErrorMessage(t, error)}\n${t('m.issues.notSentKept')}`}</Notice>
        )
      ) : null}
    </>
  );
}

/** Figma's Details card: each answer on a lined row, label left and answer right, then what is happening. */
function DetailsCard({ report, options, locked }: { report: IssueDraft; options: IssueReportingOptions; locked: boolean }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const gnName = options.gnNameEn ? localized(options.gnNameEn, options.gnNameTa ?? '') : '';
  const rows = [
    { key: 'category', label: t('m.issues.category'), value: t(`m.issues.category_${report.category ?? 'other'}`) },
    { key: 'place', label: t('m.issues.place'), value: report.locationKind === 'my_gn' ? gnName : report.locationText.trim() },
    {
      key: 'photos',
      label: t('m.issues.photoRow'),
      value: report.photos.length > 0 ? t('m.issues.photoAttached', { count: report.photos.length }) : t('m.issues.noPhoto'),
    },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Label size={15} weight={700} color={identityColors.black} header style={styles.flex}>
          {t('m.issues.details')}
        </Label>
        {locked ? null : (
          <Pressable onPress={editReport} accessibilityRole="button" hitSlop={10} style={({ pressed }) => [styles.edit, pressed && styles.pressed]}>
            <Label size={13} weight={700} color={identityColors.dropZoneEdge} align="right">
              {t('m.issues.editReport')}
            </Label>
          </Pressable>
        )}
      </View>
      <View style={styles.rows}>
        {rows.map((row, index) => (
          <Fragment key={row.key}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.row} accessible accessibilityLabel={`${row.label}: ${row.value}`}>
              <Label size={15} color={colors.textMuted}>
                {row.label}
              </Label>
              <Label size={15} weight={700} color={colors.text} align="right" style={styles.flex}>
                {row.value}
              </Label>
            </View>
          </Fragment>
        ))}
        <Label size={15} color={identityColors.black}>
          {report.description.trim()}
        </Label>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: 48, alignItems: 'center' },
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  cover: { width: '100%', height: 131, borderRadius: 15, backgroundColor: colors.surfaceVariant },
  // Figma's placeholder for the photo, kept when the member adds none.
  noCover: { backgroundColor: identityColors.coverCoral },
  middle: { gap: 26 },
  edit: { width: 61, height: 24, alignItems: 'flex-end', justifyContent: 'center' },
  card: { gap: 10, padding: 10, borderRadius: 15, borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  cardTop: { flexDirection: 'row', alignItems: 'center', height: 24 },
  rows: { gap: 13 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  block: { gap: 16 },
  declare: { gap: 8 },
});
