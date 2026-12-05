import type { IdentityDocument, IdentityReview, RegistrationProgress } from '@my-people/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@my-people/design-tokens/mobile';
import { useApiQuery, useSession } from '@my-people/mobile-ui';

import { QueryView } from '@/components/QueryView';
import { DocumentChoice } from '@/features/identity/DocumentChoice';
import { DocumentPhotos, type HelpCause } from '@/features/identity/DocumentPhotos';
import { IdentityApproved } from '@/features/identity/IdentityApproved';
import { NeedsUpdate } from '@/features/identity/NeedsUpdate';
import { ReviewPending } from '@/features/identity/ReviewPending';
import { ReviewSubmit } from '@/features/identity/ReviewSubmit';
import { SelfieCamera } from '@/features/identity/SelfieCamera';
import { SelfieTips } from '@/features/identity/SelfieTips';
import { UnableToVerify } from '@/features/identity/UnableToVerify';
import { api } from '@/lib/api';

type State = IdentityReview['state'] | 'not_submitted';

type Loaded = {
  progress: RegistrationProgress;
  review: IdentityReview | null;
  documents: IdentityDocument[];
  appealsOpen: boolean;
  assistedOpen: boolean;
};

/** The steps of sending photos for review, in order: A04, A05 or A06, A07, A08, A09. */
type Stage = 'choose' | 'photos' | 'tips' | 'selfie' | 'review';

const DOCUMENT_STEPS = new Set(['nic_front', 'nic_back', 'passport_page']);
const STATES = new Set<string>(['submitted', 'in_review', 'needs_update', 'verified', 'unable_to_verify']);

/** FR-IDV-014: after this many flagged photos the help offer is put first. */
const FLAGGED_BEFORE_HELP = 3;

/** Where to open: the step Resume setup (A18) asked for, else the first one still to do. */
function firstStage(progress: RegistrationProgress, asked: string | undefined): Stage {
  const done = (name: string) => progress.steps.find((step) => step.name === name)?.done ?? false;
  if (!done('identity_consent')) return 'choose';
  if (asked && DOCUMENT_STEPS.has(asked)) return 'photos';
  if (asked === 'selfie') return 'tips';
  if (progress.steps.some((step) => DOCUMENT_STEPS.has(step.name) && !step.done)) return 'photos';
  if (!done('selfie')) return 'tips';
  return 'review';
}

/**
 * Identity verification as the owner's Figma design draws it (5 December 2026): A04 the document and
 * consent (BR-008), A05 or A06 its photos, A07 and A08 the live selfie, A09 review and submit; then
 * A10 while a person reviews, A11 when they ask for a new photo, A12 when the identity is verified,
 * and the appeal route after "Unable to verify" (FR-IDV-013). Identity is checked by a person;
 * membership is a separate step. Help (M05) is offered throughout and put first when needed.
 */
export default function VerifyScreen() {
  const { step } = useLocalSearchParams<{ step?: string }>();
  const query = useApiQuery<Loaded>(async () => {
    const [progress, review, documents, features] = await Promise.all([
      api().getMyRegistrationProgress(),
      api().getMyIdentityReview(),
      api().getMyIdentityDocuments(),
      api().getEnabledFeatures(),
    ]);
    return {
      progress,
      review,
      documents,
      appealsOpen: features.enabled.includes('identity_appeals'),
      assistedOpen: features.enabled.includes('assisted_verification'),
    };
  });

  return (
    <View style={styles.page}>
      <QueryView query={query}>{(data) => <VerifyFlow data={data} reload={query.reload} asked={step} />}</QueryView>
    </View>
  );
}

function VerifyFlow({ data, reload, asked }: { data: Loaded; reload: () => void; asked: string | undefined }) {
  const { refresh } = useSession();
  const { progress, review, documents } = data;
  // No review but the identity was confirmed before /v1 (in the Express app): the API reports that
  // as "verified", so there is nothing to send and the member is shown as verified.
  const state: State = review?.state ?? (progress.reviewState && STATES.has(progress.reviewState) ? (progress.reviewState as State) : 'not_submitted');
  const [stages, setStages] = useState<Stage[]>(() => [firstStage(progress, asked)]);
  const stage = stages[stages.length - 1];
  const [flagged, setFlagged] = useState(0);
  const [cameraDenied, setCameraDenied] = useState(false);
  const [updatingSelfie, setUpdatingSelfie] = useState(false);
  const helpCause: HelpCause = cameraDenied ? 'no_camera' : flagged >= FLAGGED_BEFORE_HELP ? 'checks_failed' : null;

  const go = (next: Stage) => setStages((list) => [...list, next]);
  const back = () => {
    if (stages.length > 1) setStages((list) => list.slice(0, -1));
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const openHelp = () => router.push({ pathname: '/verify/assisted', params: helpCause ? { reason: helpCause } : {} });
  const onFlagged = useCallback(() => setFlagged((count) => count + 1), []);
  const onCameraDenied = useCallback(() => setCameraDenied(true), []);
  const sent = () => {
    reload();
    void refresh();
  };

  if (state === 'submitted' || state === 'in_review') return review ? <ReviewPending review={review} /> : null;
  if (state === 'verified') return <IdentityApproved review={review} />;
  if (state === 'unable_to_verify' && review) return <UnableToVerify review={review} appealsOpen={data.appealsOpen} onBack={back} />;
  if (state === 'needs_update' && review) {
    if (updatingSelfie) {
      return (
        <SelfieCamera
          onClose={() => setUpdatingSelfie(false)}
          onTips={() => setUpdatingSelfie(false)}
          onDone={() => {
            setUpdatingSelfie(false);
            reload();
          }}
          onFlagged={onFlagged}
          onCameraDenied={onCameraDenied}
        />
      );
    }
    return (
      <NeedsUpdate
        review={review}
        route={progress.route}
        documents={documents}
        assistedOpen={data.assistedOpen}
        onBack={back}
        onUploaded={reload}
        onFlagged={onFlagged}
        onCameraDenied={onCameraDenied}
        onSelfie={() => setUpdatingSelfie(true)}
        onSent={sent}
        onHelp={openHelp}
      />
    );
  }

  const consented = progress.steps.find((item) => item.name === 'identity_consent')?.done ?? false;
  switch (stage) {
    case 'choose':
      return (
        <DocumentChoice
          route={progress.route}
          consented={consented}
          onBack={back}
          onHelp={openHelp}
          onContinue={() => {
            reload();
            go('photos');
          }}
        />
      );
    case 'photos':
      return (
        <DocumentPhotos
          route={progress.route}
          documents={documents}
          onBack={back}
          onUploaded={reload}
          onFlagged={onFlagged}
          onCameraDenied={onCameraDenied}
          onContinue={() => go(documents.some((document) => document.kind === 'selfie') ? 'review' : 'tips')}
          onHelp={openHelp}
          helpCause={helpCause}
        />
      );
    case 'tips':
      return <SelfieTips onBack={back} onOpenCamera={() => go('selfie')} onHelp={openHelp} helpCause={helpCause} />;
    case 'selfie':
      return (
        <SelfieCamera
          onClose={back}
          onTips={back}
          onDone={() => {
            reload();
            setStages((list) => [...list.slice(0, -1), 'review']);
          }}
          onFlagged={onFlagged}
          onCameraDenied={onCameraDenied}
        />
      );
    case 'review':
      return (
        <ReviewSubmit
          route={progress.route}
          documents={documents}
          onBack={back}
          onEditDetails={() => router.push('/profile/edit')}
          onViewDocuments={() => go('photos')}
          onRetakeSelfie={() => go('tips')}
          onSent={sent}
        />
      );
  }
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
});
