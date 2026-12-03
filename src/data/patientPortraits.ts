export interface PatientPortraitAsset {
  key: string;
  staticSrc: string;
  motionWebmSrc?: string;
  motionMp4Src?: string;
}

/**
 * Local patient portrait asset registry mapped strictly by opaque portrait keys.
 * Filenames are neutral so they never expose clinical case diagnoses.
 *
 * Static portraits: public/portraits/patient_01.webp .. patient_05.webp
 * Optional muted mouth-motion loops (loaded gracefully when present, with static fallback):
 * public/portraits/patient_01.webm / .mp4 .. patient_05.webm / .mp4
 */
export const PATIENT_PORTRAIT_ASSETS: Record<string, PatientPortraitAsset> = {
  patient_01: {
    key: 'patient_01',
    staticSrc: '/portraits/patient_01.webp',
    motionWebmSrc: '/portraits/patient_01.webm',
    motionMp4Src: '/portraits/patient_01.mp4',
  },
  patient_02: {
    key: 'patient_02',
    staticSrc: '/portraits/patient_02.webp',
    motionWebmSrc: '/portraits/patient_02.webm',
    motionMp4Src: '/portraits/patient_02.mp4',
  },
  patient_03: {
    key: 'patient_03',
    staticSrc: '/portraits/patient_03.webp',
    motionWebmSrc: '/portraits/patient_03.webm',
    motionMp4Src: '/portraits/patient_03.mp4',
  },
  patient_04: {
    key: 'patient_04',
    staticSrc: '/portraits/patient_04.webp',
    motionWebmSrc: '/portraits/patient_04.webm',
    motionMp4Src: '/portraits/patient_04.mp4',
  },
  patient_05: {
    key: 'patient_05',
    staticSrc: '/portraits/patient_05.webp',
    motionWebmSrc: '/portraits/patient_05.webm',
    motionMp4Src: '/portraits/patient_05.mp4',
  },
};

export const CAROUSEL_PORTRAIT_KEYS = [
  'patient_01',
  'patient_02',
  'patient_03',
  'patient_04',
  'patient_05',
] as const;

export type CarouselPortraitKey = (typeof CAROUSEL_PORTRAIT_KEYS)[number];

export const CAROUSEL_PORTRAIT_LIST: PatientPortraitAsset[] = CAROUSEL_PORTRAIT_KEYS.map(
  (key) => PATIENT_PORTRAIT_ASSETS[key]
);

export function getPatientPortraitAsset(portraitKey?: string | null): PatientPortraitAsset | null {
  if (!portraitKey) return null;
  return PATIENT_PORTRAIT_ASSETS[portraitKey] ?? null;
}
