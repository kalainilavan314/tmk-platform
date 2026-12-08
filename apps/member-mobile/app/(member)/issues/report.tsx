import type { IssueCategory, IssueReportingOptions } from '@my-people/api-client';
import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, identityColors } from '@my-people/design-tokens/mobile';
import {
  BareTextInput,
  Button,
  fontFamilyFor,
  Notice,
  useApiAction,
  useApiQuery,
  useLanguage,
  useLocalized,
  useMember,
  useReloadOnFocus,
} from '@my-people/mobile-ui';

import { FieldError } from '@/components/FieldError';
import { StepScreen } from '@/components/StepScreen';
import { GnOutlineMap } from '@/features/area/GnOutlineMap';
import { Label } from '@/features/identity/parts';
import { pickImage } from '@/features/identity/pickImage';
import { updateDraft, useIssueDraft, type IssueDraft } from '@/features/issues/draft';
import { forgetPhoto, keepPhoto, photoUri } from '@/features/issues/draftPhotos';
import { draftProblems } from '@/features/issues/draftProblems';
import { issueErrorMessage } from '@/features/issues/issueErrors';
import { IssuesQueryView } from '@/features/issues/IssuesQueryView';
import { LIMITS } from '@/features/issues/labels';
import { NoAreaNotice } from '@/features/issues/NoAreaNotice';
import { PhotoThumb } from '@/features/issues/PhotoThumb';
import { CameraIcon, LocationIcon, PhoneIcon } from '@/features/issues/ReportIcons';
import { ReportingLocked } from '@/features/issues/ReportingLocked';
import { api } from '@/lib/api';

// Figma's order: Roads, Water, Lighting, Waste; the server's other categories follow, reached by
// scrolling the row sideways.
const CATEGORY_ORDER: IssueCategory[] = ['road', 'water', 'electricity', 'waste', 'agriculture', 'environment', 'public_facility', 'other'];

/**
 * H07 Report a concern, exactly as Figma draws it: the emergency numbers, Category, Location with
 * the map of the member's GN division, What is happening? with its counter, and Add a photo; Review
 * report is fixed at the bottom. Only Verified and Active members with a GN division see the form
 * (FR-RPT-017). Every change is saved on the phone at once (FR-RPT-010). An empty Location means the
 * member's own GN division; typed words describe the place. The phone's location is never asked for:
 * the map is drawn from the division on the profile.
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
      gap={13}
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
  const localized = useLocalized();
  const language = useLanguage();
  const problems = showErrors ? draftProblems(draft, options.descriptionMin) : [];
  const gnName = options.gnNameEn ? localized(options.gnNameEn, options.gnNameTa ?? '') : '';

  return (
    <>
      <View style={styles.danger} accessible>
        <PhoneIcon color={colors.primary} />
        <Label size={13} weight={600} color={colors.primary} style={styles.flex}>
          {t('m.issues.dangerFirst')}
        </Label>
      </View>

      <View style={styles.topBlock}>
        <View style={styles.block}>
          <Label size={15} weight={700} color={colors.textSecondary} header>
            {t('m.issues.category')}
          </Label>
          <CategoryChips
            categories={CATEGORY_ORDER.filter((category) => options.categories.includes(category))}
            selected={draft.category}
            onSelect={(category) => updateDraft((current) => ({ ...current, category }))}
          />
          {problems.includes('category') ? <FieldError text={t('m.issues.categoryError')} /> : null}
        </View>

        <View style={styles.field}>
          <Label size={15} weight={700} color={colors.textSecondary} header>
            {t('m.issues.place')}
          </Label>
          <View style={[styles.locationBox, problems.includes('place') && styles.invalid]}>
            <BareTextInput
              value={draft.locationText}
              placeholder={gnName}
              placeholderTextColor={colors.textMuted}
              maxLength={LIMITS.placeMax}
              label={t('m.issues.place')}
              hint={t('m.issues.placeEmptyMeansGn', { name: gnName })}
              invalid={problems.includes('place')}
              onChangeText={(locationText) =>
                // Empty means the member's own GN division; any words describe the place.
                updateDraft((current) => ({ ...current, locationText, locationKind: locationText.trim() ? 'text' : 'my_gn' }))
              }
              style={[styles.locationInput, { fontFamily: fontFamilyFor(language, 500) }]}
            />
            <LocationIcon color={colors.primary} />
          </View>
          {problems.includes('place') ? <FieldError text={t('m.issues.placeError')} /> : null}
        </View>

        <GnOutlineMap gnCode={options.gnCode} label={t('m.issues.mapLabel', { name: gnName })} />
      </View>

      <View style={styles.bottomBlock}>
        <View style={styles.block}>
          <View style={styles.describe}>
            <Label size={15} weight={700} color={colors.textSecondary} header>
              {t('m.issues.descriptionLabel')}
            </Label>
            <BareTextInput
              value={draft.description}
              multiline
              textAlignVertical="top"
              maxLength={LIMITS.descriptionMax}
              label={t('m.issues.descriptionLabel')}
              invalid={problems.includes('description')}
              onChangeText={(description) => updateDraft((current) => ({ ...current, description }))}
              style={[
                styles.descriptionBox,
                { fontFamily: fontFamilyFor(language, 400) },
                problems.includes('description') && styles.invalid,
              ]}
            />
          </View>
          <Label size={13} color={colors.textMuted}>
            {t('m.issues.descriptionCounter', { count: draft.description.length, max: LIMITS.descriptionMax })}
          </Label>
          {problems.includes('description') ? (
            <FieldError text={t('m.issues.descriptionError', { min: options.descriptionMin })} />
          ) : null}
        </View>

        <PhotoBlock draft={draft} maxPhotos={options.maxPhotos} lostPhotos={lostPhotos} />
      </View>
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
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('m.issues.category')}>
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
            <Label size={15} weight={600} color={chosen ? colors.onPrimary : identityColors.black}>
              {t(`m.issues.category_${category}`)}
            </Label>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/**
 * Figma's dashed "Add a photo" box: it opens the camera (or, on the web, the file picker). Added
 * photos show above it, each with a remove button; at the limit the box goes.
 */
function PhotoBlock({ draft, maxPhotos, lostPhotos }: { draft: IssueDraft; maxPhotos: number; lostPhotos: number }) {
  const { t } = useTranslation();
  const [denied, setDenied] = useState(false);
  const add = useApiAction(async () => {
    setDenied(false);
    const picked = await pickImage('camera');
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
      {draft.photos.length < maxPhotos ? (
        <Pressable
          onPress={() => {
            if (!add.busy) void add.run();
          }}
          accessibilityRole="button"
          accessibilityLabel={t('m.issues.addPhoto')}
          accessibilityHint={t('m.issues.photosHint', { max: maxPhotos })}
          accessibilityState={{ busy: add.busy }}
          style={({ pressed }) => [styles.drop, pressed && styles.pressed]}>
          {add.busy ? <ActivityIndicator color={identityColors.dropZoneEdge} /> : <CameraIcon color={identityColors.dropZoneEdge} />}
          <Label size={15} weight={600} align="center" color={identityColors.dropZoneEdge}>
            {t('m.issues.addPhoto')}
          </Label>
        </Pressable>
      ) : null}
      {denied ? <Notice tone="warning">{t('m.issues.cameraDenied')}</Notice> : null}
      {add.error ? <Notice tone="error">{issueErrorMessage(t, add.error)}</Notice> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: 48, alignItems: 'center' },
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  // Figma 62:1720: 65 tall, 10 padding, the phone icon 18 from the words.
  danger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    minHeight: 65,
    padding: 10,
    borderRadius: 10,
    backgroundColor: identityColors.dangerPanel,
    marginBottom: 2,
  },
  topBlock: { gap: 13 },
  bottomBlock: { gap: 22 },
  block: { gap: 13 },
  field: { gap: 8 },
  describe: { gap: 10 },
  chips: { flexDirection: 'row', gap: 16 },
  chip: { minWidth: 68, padding: 10, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary },
  chipOff: { borderWidth: 1, borderColor: identityColors.cardEdgeStrong, backgroundColor: colors.card },
  locationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  locationInput: { flex: 1, fontSize: 15, color: colors.text, padding: 0 },
  descriptionBox: {
    height: 77,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: identityColors.cardEdgeStrong,
    backgroundColor: colors.card,
    fontSize: 13,
    color: identityColors.black,
  },
  invalid: { borderColor: colors.error },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  drop: {
    height: 92,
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
});
