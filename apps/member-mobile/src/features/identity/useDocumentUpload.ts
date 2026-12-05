import { ApiError, type IdentityDocumentKind } from '@my-people/api-client';
import { useEffect, useRef, useState } from 'react';

import { useApiAction } from '@my-people/mobile-ui';

import { api } from '@/lib/api';
import { noAnswer } from '@/lib/errors';

import { discardImage, pickImage, type PickedImage } from './pickImage';

export type Advice = 'blurry' | 'too_dark' | 'glare' | 'too_small';

type Next = { source: 'camera' | 'library' } | { image: PickedImage };

type Options = {
  onUploaded: () => void;
  /** M05: the server's checks flagged the photo just received (FR-IDV-014 counts these). */
  onFlagged?: () => void;
  /** M05: the camera could not be opened. */
  onCameraDenied?: () => void;
};

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // the API's limit (FR-REG-010), checked before anything is sent

/**
 * Sending one identity image (A05, A06, A08, A11, A17). Only a photo the server acknowledged counts as
 * received (BR-020). While it uploads, `percent` says how much is sent. When the connection drops the
 * photo is kept, in memory and the app's private cache, so `retry` sends the same photo without taking
 * it again (FR-REG-034); the cached copy is deleted once the server has it, or when it is replaced or
 * the screen is left (FR-REG-035). After an upload the server's capture advice (blur, darkness, glare,
 * size) is returned; the photo still counts, and the member decides whether to retake it (M01).
 */
export function useDocumentUpload(kind: IdentityDocumentKind, { onUploaded, onFlagged, onCameraDenied }: Options) {
  const [denied, setDenied] = useState(false);
  const [held, setHeld] = useState<PickedImage | null>(null);
  const [interrupted, setInterrupted] = useState(false);
  const [progress, setProgress] = useState<{ sent: number; total: number } | null>(null);
  // The share sent when the connection dropped, for A17's "Paused at 62%".
  const [pausedAt, setPausedAt] = useState(0);
  const [advice, setAdvice] = useState<Advice[]>([]);
  const heldRef = useRef<PickedImage | null>(null);

  const hold = (image: PickedImage | null) => {
    if (heldRef.current && heldRef.current !== image) discardImage(heldRef.current);
    heldRef.current = image;
    setHeld(image);
  };

  // Leaving the screen abandons a photo that was never sent.
  useEffect(
    () => () => {
      if (heldRef.current) discardImage(heldRef.current);
    },
    [],
  );

  const percentOf = (value: { sent: number; total: number } | null) =>
    value && value.total > 0 ? Math.min(100, Math.round((value.sent / value.total) * 100)) : 0;

  const upload = useApiAction(async (next: Next) => {
    let image: PickedImage;
    if ('image' in next) {
      image = next.image;
      hold(image);
    } else {
      setDenied(false);
      const picked = await pickImage(next.source, kind === 'selfie');
      if ('denied' in picked) {
        setDenied(true);
        if (next.source === 'camera') onCameraDenied?.();
        return;
      }
      if ('cancelled' in picked) return;
      hold(picked.image);
      image = picked.image;
    }
    setInterrupted(false);
    setAdvice([]);
    if (image.byteSize > MAX_IMAGE_BYTES) {
      hold(null);
      throw new ApiError(413, 'too_large', null);
    }
    let last = { sent: 0, total: image.byteSize };
    setProgress(last);
    try {
      const stored = await api().uploadIdentityDocument(kind, image.body, image.contentType, (sent, total) => {
        last = { sent, total };
        setProgress(last);
      });
      setAdvice(stored.quality?.problems ?? []);
      if (stored.quality?.problems.length) onFlagged?.();
    } catch (error) {
      if (noAnswer(error)) {
        setPausedAt(percentOf(last));
        setInterrupted(true);
      } else {
        hold(null); // refused (wrong type, too large): the same file cannot succeed
      }
      throw error;
    } finally {
      setProgress(null);
    }
    hold(null);
    onUploaded();
  });

  const showInterrupted = interrupted && held !== null;
  return {
    busy: upload.busy,
    error: showInterrupted ? null : upload.error,
    /** How much of the current upload is sent, 0 to 100; null when nothing is being sent. */
    percent: progress && upload.busy ? percentOf(progress) : null,
    interrupted: showInterrupted,
    pausedAt,
    denied,
    advice: upload.busy ? [] : advice,
    take: (source: 'camera' | 'library') => void upload.run({ source }),
    send: (image: PickedImage) => void upload.run({ image }),
    retry: () => {
      if (heldRef.current) void upload.run({ image: heldRef.current });
    },
  };
}

export type DocumentUpload = ReturnType<typeof useDocumentUpload>;
