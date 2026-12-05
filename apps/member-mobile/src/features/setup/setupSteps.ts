import type { RegistrationProgress } from '@my-people/api-client';
import type { Href } from 'expo-router';

export type SetupKey = 'account' | 'document' | 'selfie' | 'submit' | 'update' | 'profile';

export type SetupStep = {
  key: SetupKey;
  done: boolean;
  /** Open only after an earlier step: the profile waits for identity approval. */
  locked: boolean;
  /** Figma's "Next · about 1 minute". */
  minutes: number;
  href: Href;
};

const DOCUMENT_STEPS = new Set(['identity_consent', 'nic_front', 'nic_back', 'passport_page']);
const IN_REVIEW = new Set(['submitted', 'in_review']);

/**
 * A18's five steps from the API's progress, which stays the source of truth: the account, the identity
 * document (consent and its photos), the selfie, review and submit (or the reviewer's update request),
 * then the profile and area, which opens once the identity is approved.
 */
export function setupSteps(progress: RegistrationProgress): SetupStep[] {
  const done = (name: string) => progress.steps.find((step) => step.name === name)?.done ?? false;
  const documentDone = progress.steps.filter((step) => DOCUMENT_STEPS.has(step.name)).every((step) => step.done);
  const verified = progress.reviewState === 'verified';
  const needsUpdate = progress.reviewState === 'needs_update';
  const submitted = verified || (progress.reviewState !== null && IN_REVIEW.has(progress.reviewState)) || (done('submit') && !needsUpdate);
  const verifyAt = (step: string | null): Href => (step ? { pathname: '/verify', params: { step } } : '/verify');

  return [
    { key: 'account', done: true, locked: false, minutes: 0, href: '/' },
    { key: 'document', done: documentDone || submitted, locked: false, minutes: 2, href: verifyAt(progress.nextStep) },
    { key: 'selfie', done: done('selfie') || submitted, locked: false, minutes: 1, href: verifyAt('selfie') },
    needsUpdate
      ? { key: 'update', done: false, locked: false, minutes: 2, href: '/verify' }
      : { key: 'submit', done: submitted, locked: false, minutes: 1, href: '/verify' },
    { key: 'profile', done: false, locked: !verified, minutes: 1, href: '/setup/survey' },
  ];
}
