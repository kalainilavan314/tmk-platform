import Ionicons from '@expo/vector-icons/Ionicons';
import type { IssueCategory, IssueReportingOptions } from '@my-people/api-client';
import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import {
  Button,
  confirmAction,
  Notice,
  SegmentedControl,
  TextField,
  useApiAction,
  useApiQuery,
  useLanguage,
  useLocalized,
  useMember,
  useReloadOnFocus,
} from '@my-people/mobile-ui';

import { FieldError } from '@/components/FieldError';
import { StepScreen } from '@/components/StepScreen';
import { Label, TextAction } from '@/features/identity/parts';
import { pickImage } from '@/features/identity/pickImage';
import { resetDraft, updateDraft, useIssueDraft, type IssueDraft } from '@/features/issues/draft';
import { forgetPhoto, keepPhoto, photoUri } from '@/features/issues/draftPhotos';
import { draftProblems } from '@/features/issues/draftProblems';
import { issueErrorMessage } from '@/features/issues/issueErrors';
import { IssuesQueryView } from '@/features/issues/IssuesQueryView';
import { LIMITS } from '@/features/issues/labels';
import { NoAreaNotice } from '@/features/issues/NoAreaNotice';
import { PhotoThumb } from '@/features/issues/PhotoThumb';
import { ReportingLocked } from '@/features/issues/ReportingLocked';
import { VoiceInput } from '@/features/voice/VoiceInput';
import { appendTranscript } from '@/features/voice/voiceTypes';
import { api } from '@/lib/api';
import { useFeatureEnabled } from '@/lib/useFeatureEnabled';

/**
 * H07 Report a concern, as Figma draws it: the emergency numbers first, then category, location,
 * what is happening and a photo, with Review report fixed at the bottom. Only Verified and Active
 * members with a GN division on their profile see the form (FR-RPT-017); without one, the no-area
 * notice sends them to set it, because every case starts with their GN coordinator (W03), whatever
 * place the report describes. Every change is saved on the phone at once (FR-RPT-010); Review report
 * checks the fields first and shows what is missing beside each one (FR-RPT-008).
 *
 * Figma's map is left out: the phone's location is never asked for, and there are no GN boundaries
 * to draw, so a map would only pretend to know the place. The title field stays because every case
 * needs one.
 */
export default function ReportIssueScreen() {
  const { t } = useTranslation();
  const member = useMember();
  const options = useApiQuery(() => api().getIssueReportingOptions());
  useReloadOnFocus(options.reload);
  const { draft, lostPhotos } = useIssueDraft(member.id);
  const [showErrors, setShowErrors] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/issues'));

  const ready = options.data?.allowed && options.data.hasArea ? options.data : null;
  const review = () => {
    if (!ready || !draft) return;
    if (draftProblems(draft, ready.descriptionMin).length > 0) {
      setShowErrors(true);
      return;
    }
    router.push('/issues/review');
  };

  return (
    <StepScreen
      title={t('m.issues.reportTitle')}
      subtitle={ready ? t('m.issues.draftSaved') : undefined}
      steps={0}
      current={0}
      panelTop={36}
      gap={18}
      onBack={back}
      footer={ready && draft ? <Button label={t('m.issues.reviewReport')} onPress={review} /> : undefined}>
      <IssuesQueryView query={options}>
        {(data) => {
          if (!data.allowed) return <ReportingLocked reason={data.reason} />;
          if (!data.hasArea) return <NoAreaNotice />;
          if (!draft) {
            return (
              <View style={styles.loading} accessibilityRole="progressbar" accessibilityLabel={t('m.common.loading')}>
                <ActivityIndicator color={colors.primary} />
              </View>
            );
          }
          return <ReportForm options={data} draft={draft} lostPhotos={lostPhotos} showErrors={showErrors} />;
        }}
      </IssuesQueryView>
    </StepScreen>
  );
}

type FormProps = { options: IssueReportingOptions; draft: IssueDraft; lostPhotos: number; showErrors: boolean };

function ReportForm({ options, draft, lostPhotos, showErrors }: FormProps) {
  const { t } = useTranslation();
  const problems = showErrors ? draftProblems(draft, options.descriptionMin) : [];

  return (
    <>
      <View style={styles.danger} accessible>
        <Ionicons name="call-outline" size={18} color={colors.primary} accessible={false} />
        <Label size={13} weight={600} color={colors.primary} style={styles.flex}>
          {t('m.issues.dangerFirst')}
        </Label>
      </View>

      <View style={styles.block}>
        <Label size={15} weight={700} color={colors.textSecondary}>
          {t('m.issues.category')}
        </Label>
        <CategoryChips
          categories={options.categories}
          selected={draft.category}
          onSelect={(category) => updateDraft((current) => ({ ...current, category }))}
        />
        {problems.includes('category') ? <FieldError text={t('m.issues.categoryError')} /> : null}
      </View>

      <TextField
        label={t('m.issues.titleLabel')}
        placeholder={t('m.issues.titlePlaceholder')}
        value={draft.title}
        maxLength={LIMITS.titleMax}
        onChangeText={(title) => updateDraft((current) => ({ ...current, title }))}
        error={problems.includes('title') ? t('m.issues.titleError') : null}
      />

      <PlaceBlock draft={draft} options={options} error={problems.includes('place')} />

      <View style={styles.block}>
        <TextField
          label={t('m.issues.descriptionLabel')}
          placeholder={t('m.issues.descriptionHint', { min: options.descriptionMin })}
          value={draft.description}
          multiline
          textAlignVertical="top"
          maxLength={LIMITS.descriptionMax}
          onChangeText={(description) => updateDraft((current) => ({ ...current, description }))}
          error={problems.includes('description') ? t('m.issues.descriptionError', { min: options.descriptionMin }) : null}
        />
        <Label size={13} color={colors.textMuted}>
          {t('m.issues.descriptionCounter', { count: draft.description.trim().length, max: LIMITS.descriptionMax.toLocaleString('en') })}
        </Label>
        <VoiceReport />
      </View>

      <PhotoBlock draft={draft} maxPhotos={options.maxPhotos} lostPhotos={lostPhotos} />

      {problems.length > 0 ? <Notice tone="error">{t('m.issues.fixErrors')}</Notice> : null}
      <DiscardDraft draft={draft} />
    </>
  );
}

/** Figma's category buttons: red when chosen, white with a fine edge otherwise; one at a time. */
function CategoryChips({
  categories,
  selected,
  onSelect,
}: {
  categories: IssueCategory[];
  selected: IssueCategory | null;
  onSelect: (category: IssueCategory) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t('m.issues.category')}>
      {categories.map((category) => {
        const chosen = category === selected;
        return (
          <Pressable
            key={category}
            onPress={() => onSelect(category)}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            aria-checked={chosen}
            style={({ pressed }) => [styles.chip, chosen ? styles.chipOn : styles.chipOff, pressed && styles.pressed]}>
            <Label size={15} weight={600} color={chosen ? colors.onPrimary : colors.text}>
              {t(`m.issues.category_${category}`)}
            </Label>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Where the problem is: the member's GN division, a landmark, or typed words, in Figma's location
 * box with the red pin. The phone's location is never asked for.
 */
function PlaceBlock({ draft, options, error }: { draft: IssueDraft; options: IssueReportingOptions; error: boolean }) {
  const { t } = useTranslation();
  const localized = useLocalized();
  // The form is shown only with a GN division on the profile (hasArea), so "my GN division" is always a choice.
  const gnName = options.gnNameEn ? localized(options.gnNameEn, options.gnNameTa ?? '') : '';
  const landmark = draft.locationKind === 'landmark';
  const pin = <Ionicons name="location-outline" size={16} color={colors.primary} accessible={false} />;

  return (
    <View style={styles.block}>
      <Label size={15} weight={700} color={colors.textSecondary}>
        {t('m.issues.place')}
      </Label>
      <SegmentedControl
        label={t('m.issues.place')}
        selected={draft.locationKind}
        onSelect={(locationKind) => updateDraft((current) => ({ ...current, locationKind }))}
        options={[
          { key: 'my_gn', label: t('m.issues.placeMyGn') },
          { key: 'landmark', label: t('m.issues.placeLandmark') },
          { key: 'text', label: t('m.issues.placeText') },
        ]}
      />
      {draft.locationKind === 'my_gn' ? (
        <View style={styles.placeBox} accessible accessibilityLabel={t('m.issues.placeMyGnBody', { name: gnName })}>
          <Label size={15} weight={500} color={colors.text} style={styles.flex}>
            {gnName}
          </Label>
          {pin}
        </View>
      ) : (
        <TextField
          label={landmark ? t('m.issues.landmarkLabel') : t('m.issues.placeTextLabel')}
          placeholder={landmark ? t('m.issues.landmarkPlaceholder') : t('m.issues.placeTextPlaceholder')}
          value={draft.locationText}
          maxLength={LIMITS.placeMax}
          onChangeText={(locationText) => updateDraft((current) => ({ ...current, locationText }))}
          trailing={pin}
          error={error ? t('m.issues.placeError') : null}
        />
      )}
    </View>
  );
}

/**
 * M43 voice report (FR-VOI-001): speak the description in Tamil or English; the words are added to the
 * box for the member to check and correct before review. Shown only while voice_reports is on; typing
 * always works (BR-144), and no audio leaves the device.
 */
function VoiceReport() {
  const on = useFeatureEnabled('voice_reports');
  const language = useLanguage();
  if (!on) return null;
  return (
    <VoiceInput
      language={language}
      onTranscript={(spoken) =>
        updateDraft((current) => ({
          ...current,
          description: appendTranscript(current.description, spoken).slice(0, LIMITS.descriptionMax),
        }))
      }
    />
  );
}

/**
 * Figma's dashed "Add a photo" box opens the camera; "Choose a photo" under it picks one already on
 * the phone. Up to maxPhotos, each copied into the app's own storage until the report is sent.
 */
function PhotoBlock({ draft, maxPhotos, lostPhotos }: { draft: IssueDraft; maxPhotos: number; lostPhotos: number }) {
  const { t } = useTranslation();
  const [denied, setDenied] = useState(false);
  const add = useApiAction(async (source: 'camera' | 'library') => {
    setDenied(false);
    const picked = await pickImage(source);
    if ('denied' in picked) {
      setDenied(true);
      return;
    }
    if ('cancelled' in picked) return;
    const key = Crypto.randomUUID();
    await keepPhoto(picked.image, key);
    updateDraft((current) =>
      current.photos.length >= maxPhotos ? current : { ...current, photos: [...current.photos, { key, photoId: null }] },
    );
  });
  const remove = (key: string) => {
    forgetPhoto(key);
    updateDraft((current) => ({ ...current, photos: current.photos.filter((photo) => photo.key !== key) }));
  };
  const full = draft.photos.length >= maxPhotos;

  return (
    <View style={styles.block}>
      {lostPhotos > 0 ? <Notice tone="warning">{t('m.issues.photosLost')}</Notice> : null}
      {draft.photos.length > 0 ? (
        <View style={styles.thumbs}>
          {draft.photos.map((photo, index) => (
            <PhotoThumb
              key={photo.key}
              uri={photoUri(photo.key)}
              number={index + 1}
              uploaded={photo.photoId !== null}
              onRemove={() => remove(photo.key)}
            />
          ))}
        </View>
      ) : null}
      {full ? (
        <Label size={13} color={colors.textMuted}>
          {t('m.issues.photosFull')}
        </Label>
      ) : (
        <>
          <Pressable
            onPress={() => {
              if (!add.busy) void add.run('camera');
            }}
            accessibilityRole="button"
            accessibilityLabel={t('m.issues.addPhoto')}
            accessibilityHint={t('m.issues.photosHint', { max: maxPhotos })}
            accessibilityState={{ busy: add.busy }}
            style={({ pressed }) => [styles.drop, pressed && styles.pressed]}>
            {add.busy ? (
              <ActivityIndicator color={identityColors.dropZoneEdge} />
            ) : (
              <Ionicons name="camera-outline" size={22} color={identityColors.dropZoneEdge} accessible={false} />
            )}
            <Label size={15} weight={600} align="center" color={identityColors.dropZoneEdge}>
              {t('m.issues.addPhoto')}
            </Label>
          </Pressable>
          <View style={styles.photoLine}>
            <Label size={13} color={colors.textMuted} style={styles.flex}>
              {t('m.issues.photosHint', { max: maxPhotos })}
            </Label>
            <TextAction label={t('m.issues.choosePhoto')} size={13} onPress={() => void add.run('library')} />
          </View>
        </>
      )}
      {denied ? <Notice tone="warning">{t('m.issues.cameraDenied')}</Notice> : null}
      {add.error ? <Notice tone="error">{issueErrorMessage(t, add.error)}</Notice> : null}
    </View>
  );
}

function DiscardDraft({ draft }: { draft: IssueDraft }) {
  const { t } = useTranslation();
  const started = Boolean(
    draft.category || draft.title.trim() || draft.description.trim() || draft.locationText.trim() || draft.photos.length,
  );
  if (!started) return null;
  const discard = async () => {
    const confirmed = await confirmAction({
      title: t('m.issues.discardTitle'),
      message: t('m.issues.discardBody'),
      confirmLabel: t('m.issues.discardDraft'),
      cancelLabel: t('m.common.cancel'),
      destructive: true,
    });
    if (confirmed) resetDraft();
  };
  return <TextAction label={t('m.issues.discardDraft')} align="center" onPress={() => void discard()} />;
}

const styles = StyleSheet.create({
  loading: { paddingVertical: 48, alignItems: 'center' },
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  danger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    minHeight: 65,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.primaryContainer,
  },
  block: { gap: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 10 },
  chip: { minHeight: 44, minWidth: 68, paddingHorizontal: 14, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary },
  chipOff: { borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  placeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  drop: {
    minHeight: 92,
    padding: 10,
    gap: 7,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: identityColors.dropZoneEdge,
    backgroundColor: identityColors.dropZone,
  },
  photoLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
