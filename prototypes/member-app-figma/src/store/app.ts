import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Lang = 'ta' | 'en';
export type Rsvp = 'going' | 'maybe' | 'declined';
export type Appearance = 'light' | 'dark' | 'system';

type Prefs = {
  push: boolean;
  sms: boolean;
  faceId: boolean;
  volunteerContact: boolean;
  eventPhotos: boolean;
  surveyAnswers: boolean;
  showFirstName: boolean;
  showDistrict: boolean;
};

type State = {
  hydrated: boolean;
  lang: Lang | null;
  signedIn: boolean;
  /** Identity verified and membership active (controls the card, BRD CARD). */
  membershipActive: boolean;
  /** Large-text mode independent of the phone setting (M44 / BRD VOI). */
  textScale: number;
  /** Speak screen titles and hints aloud (voice guide for low-literacy users). */
  voiceGuide: boolean;
  dataSaver: boolean;
  appearance: Appearance;
  prefs: Prefs;
  rsvps: Record<string, Rsvp>;
  remind: Record<string, boolean>;
  lastSynced: number | null;

  setLang: (l: Lang) => void;
  signIn: () => void;
  setMembershipActive: (b: boolean) => void;
  signOut: () => void;
  setTextScale: (n: number) => void;
  setVoiceGuide: (b: boolean) => void;
  setDataSaver: (b: boolean) => void;
  setAppearance: (a: Appearance) => void;
  setPref: (k: keyof Prefs, v: boolean) => void;
  setRsvp: (eventId: string, r: Rsvp, remind: boolean) => void;
  markSynced: () => void;
};

export const useApp = create<State>()(
  persist(
    (set) => ({
      hydrated: false,
      lang: null,
      signedIn: false,
      membershipActive: true,
      textScale: 1,
      voiceGuide: true,
      dataSaver: false,
      appearance: 'light',
      prefs: {
        push: true,
        sms: true,
        faceId: true,
        volunteerContact: true,
        eventPhotos: false,
        surveyAnswers: true,
        showFirstName: true,
        showDistrict: false,
      },
      rsvps: { 'village-meeting': 'going' },
      remind: { 'village-meeting': true },
      lastSynced: null,

      setLang: (lang) => set({ lang }),
      signIn: () => set({ signedIn: true, lastSynced: Date.now() }),
      signOut: () => set({ signedIn: false }),
      setMembershipActive: (membershipActive) => set({ membershipActive }),
      setTextScale: (textScale) => set({ textScale }),
      setVoiceGuide: (voiceGuide) => set({ voiceGuide }),
      setDataSaver: (dataSaver) => set({ dataSaver }),
      setAppearance: (appearance) => set({ appearance }),
      setPref: (k, v) => set((s) => ({ prefs: { ...s.prefs, [k]: v } })),
      setRsvp: (id, r, remind) =>
        set((s) => ({ rsvps: { ...s.rsvps, [id]: r }, remind: { ...s.remind, [id]: remind } })),
      markSynced: () => set({ lastSynced: Date.now() }),
    }),
    {
      name: 'my-people-app',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated, ...rest }) => rest,
      onRehydrateStorage: () => () => useApp.setState({ hydrated: true }),
    },
  ),
);
