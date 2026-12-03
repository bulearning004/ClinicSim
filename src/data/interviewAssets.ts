import { PatientPortraitAsset } from './patientPortraits.js';

/**
 * Local static assets for the Thai clinic game-styled interview screen.
 * Saved under public/assets/interview/ with PNG transparency preserved.
 */

export const INTERVIEW_ASSETS = {
  background: '/assets/interview/interview-background.webp',
  patientFrame: '/assets/interview/patient-frame.webp',
  screeningPanel: '/assets/interview/screening-panel.webp',
  nurseIcon: '/assets/interview/nurse-icon.webp',
  flipchartFrame: '/assets/interview/flipchart-frame.webp',
  clinicLogo: '/assets/landing/clinic-logo.webp',
} as const;

/**
 * Interview-only patient WebP + MP4 pairs under public/assets/interview/patients/,
 * mapped strictly by the server-provided opaque portraitKey.
 *
 * All 5 WebP portraits (960x720) and 5 MP4s (640x480) are exact 4:3.
 * Waiting-room queue videos and briefing/carousel portraits remain separate.
 */
export const INTERVIEW_PATIENT_PORTRAIT_ASSETS: Record<string, PatientPortraitAsset> = {
  patient_01: {
    key: 'patient_01',
    staticSrc: '/assets/interview/patients/thanakrit.webp',
    motionMp4Src: '/assets/interview/patients/thanakrit.mp4',
  },
  patient_02: {
    key: 'patient_02',
    staticSrc: '/assets/interview/patients/pimchanok.webp',
    motionMp4Src: '/assets/interview/patients/pimchanok.mp4',
  },
  patient_03: {
    key: 'patient_03',
    staticSrc: '/assets/interview/patients/nattanai.webp',
    motionMp4Src: '/assets/interview/patients/nattanai.mp4',
  },
  patient_04: {
    key: 'patient_04',
    staticSrc: '/assets/interview/patients/kitti.webp',
    motionMp4Src: '/assets/interview/patients/kitti.mp4',
  },
  patient_05: {
    key: 'patient_05',
    staticSrc: '/assets/interview/patients/siriporn.webp',
    motionMp4Src: '/assets/interview/patients/siriporn.mp4',
  },
};

export function getInterviewPatientPortraitAsset(
  portraitKey?: string | null
): PatientPortraitAsset | null {
  if (!portraitKey) return null;
  return INTERVIEW_PATIENT_PORTRAIT_ASSETS[portraitKey] ?? null;
}

/**
 * Measured geometry of patient-frame.png (1402x1122, RGBA transparent center):
 * - Outer gold border: x=[4.71%..95.08%], y=[7.40%..91.44%]
 * - Inner opening:     x=[6.13%..93.65%], y=[9.45%..89.57%]
 *
 * With outer ratio 1230/1000 (~1.23, within 1.5% of native 1402/1122) and media
 * centerline inset (88.9% W x 82.05% H), the inner clipped media slot is an exact
 * 4:3 frame (1.333:1) matching both the 1448x1086 PNGs and 640x480 MP4s.
 */
export const PATIENT_FRAME_ASPECT_RATIO = '1230 / 1000';

export const PATIENT_FRAME_MEDIA_INSET = {
  left: '5.45%',
  right: '5.65%',
  top: '8.45%',
  bottom: '9.5%',
  borderRadius: '6.8% / 8.5%',
} as const;
