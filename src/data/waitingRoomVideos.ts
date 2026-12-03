/**
 * Deterministic mapping from server-returned opaque portrait keys to local
 * waiting-room nurse call MP4 clips under public/videos/waiting-room/,
 * plus normalized button hit-area bounds measured directly from the 1920x1080 frames.
 *
 * File mapping:
 * - waiting-loop.mp4    <- 01Patients_waiting_in_clinic...
 * - call-patient-01.mp4 <- 02... (patient_01, คุณธนกฤต)
 * - call-patient-02.mp4 <- 03... (patient_02, คุณพิมพ์ชนก)
 * - call-patient-03.mp4 <- 04... (patient_03, คุณณัฐดนัย)
 * - call-patient-04.mp4 <- 05... (patient_04, คุณกิตติ)
 * - call-patient-05.mp4 <- 06... (patient_05, คุณศิริพร)
 */

export interface NormalizedRectPct {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface WaitingRoomClipLayout {
  src: string;
  aspectRatio: number; // 1920 / 1080
  /** Baked-in bottom-left "กลับหน้าเริ่มต้น" button bounds (percent of displayed 16:9 image). */
  backButtonBounds: NormalizedRectPct | null;
  /** Baked-in bottom-right "เรียกคนไข้ตามคิว" button bounds, or null if absent in this clip. */
  callButtonBounds: NormalizedRectPct | null;
}

export const WAITING_ROOM_LOOP_VIDEO_SRC = '/videos/waiting-room/waiting-loop.mp4';

/**
 * Measured from 1920x1080 frames of all 6 MP4 files:
 * - Back button ("< กลับหน้าเริ่มต้น"): x=[38..439], y=[952..1049] (identical across waiting-loop & call-patient-01..05)
 * - Call button ("เรียกคนไข้ตามคิว"):    x=[1435..1889], y=[948..1051] (present in waiting-loop.mp4 only; absent in call clips)
 */
export const BAKED_BACK_BUTTON_BOUNDS: NormalizedRectPct = {
  left: 1.98,
  top: 88.15,
  width: 20.89,
  height: 8.98,
};

export const BAKED_CALL_BUTTON_BOUNDS: NormalizedRectPct = {
  left: 74.74,
  top: 87.78,
  width: 23.65,
  height: 9.54,
};

export const WAITING_LOOP_CLIP_LAYOUT: WaitingRoomClipLayout = {
  src: WAITING_ROOM_LOOP_VIDEO_SRC,
  aspectRatio: 1920 / 1080,
  backButtonBounds: BAKED_BACK_BUTTON_BOUNDS,
  callButtonBounds: BAKED_CALL_BUTTON_BOUNDS,
};

export const PATIENT_CALL_VIDEO_BY_KEY: Record<string, string> = {
  patient_01: '/videos/waiting-room/call-patient-01.mp4',
  patient_02: '/videos/waiting-room/call-patient-02.mp4',
  patient_03: '/videos/waiting-room/call-patient-03.mp4',
  patient_04: '/videos/waiting-room/call-patient-04.mp4',
  patient_05: '/videos/waiting-room/call-patient-05.mp4',
};

export const PATIENT_CALL_CLIP_LAYOUT_BY_KEY: Record<string, WaitingRoomClipLayout> = {
  patient_01: {
    src: PATIENT_CALL_VIDEO_BY_KEY.patient_01,
    aspectRatio: 1920 / 1080,
    backButtonBounds: BAKED_BACK_BUTTON_BOUNDS,
    callButtonBounds: null,
  },
  patient_02: {
    src: PATIENT_CALL_VIDEO_BY_KEY.patient_02,
    aspectRatio: 1920 / 1080,
    backButtonBounds: BAKED_BACK_BUTTON_BOUNDS,
    callButtonBounds: null,
  },
  patient_03: {
    src: PATIENT_CALL_VIDEO_BY_KEY.patient_03,
    aspectRatio: 1920 / 1080,
    backButtonBounds: BAKED_BACK_BUTTON_BOUNDS,
    callButtonBounds: null,
  },
  patient_04: {
    src: PATIENT_CALL_VIDEO_BY_KEY.patient_04,
    aspectRatio: 1920 / 1080,
    backButtonBounds: BAKED_BACK_BUTTON_BOUNDS,
    callButtonBounds: null,
  },
  patient_05: {
    src: PATIENT_CALL_VIDEO_BY_KEY.patient_05,
    aspectRatio: 1920 / 1080,
    backButtonBounds: BAKED_BACK_BUTTON_BOUNDS,
    callButtonBounds: null,
  },
};

export const ALL_WAITING_ROOM_VIDEO_PATHS: string[] = [
  WAITING_ROOM_LOOP_VIDEO_SRC,
  ...Object.values(PATIENT_CALL_VIDEO_BY_KEY),
];

export function getPatientCallVideoSrc(portraitKey?: string | null): string | null {
  if (!portraitKey) return null;
  return PATIENT_CALL_VIDEO_BY_KEY[portraitKey] ?? null;
}

export function getPatientCallClipLayout(portraitKey?: string | null): WaitingRoomClipLayout | null {
  if (!portraitKey) return null;
  return PATIENT_CALL_CLIP_LAYOUT_BY_KEY[portraitKey] ?? null;
}
