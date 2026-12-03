import { CAROUSEL_PORTRAIT_KEYS } from '../data/patientPortraits.js';

export const CAROUSEL_CARD_COUNT = CAROUSEL_PORTRAIT_KEYS.length;
export const CAROUSEL_STEP_ANGLE_DEG = 360 / CAROUSEL_CARD_COUNT; // 72 deg

export interface CarouselResponsiveMetrics {
  perspectivePx: number;
  radiusPx: number;
  cardWidthPx: number;
  cardHeightPx: number;
  stageHeightPx: number;
}

export interface CarouselCardVisualState {
  cardAngleDeg: number;
  effectiveAngleDeg: number;
  closeness: number; // 1 = directly front-center, 0 = directly rear
  opacity: number;
  brightness: number;
  saturation: number;
  zIndex: number;
  isFront: boolean;
}

/**
 * Normalizes an angle in degrees into the signed interval (-180, 180].
 */
export function normalizeSignedAngle(deg: number): number {
  let angle = ((deg % 360) + 360) % 360;
  if (angle > 180) {
    angle -= 360;
  }
  return Object.is(angle, -0) ? 0 : angle;
}

/**
 * Returns the 0..4 ring index for a server-returned opaque portrait key, or -1 if unknown.
 */
export function getCarouselIndexForKey(portraitKey?: string | null): number {
  if (!portraitKey) return -1;
  return CAROUSEL_PORTRAIT_KEYS.indexOf(portraitKey as (typeof CAROUSEL_PORTRAIT_KEYS)[number]);
}

/**
 * Fixed angular placement of each card on the 5-card 3D ring.
 */
export function getCardAngleDeg(index: number): number {
  return index * CAROUSEL_STEP_ANGLE_DEG;
}

/**
 * Computes the exact target ring rotation (in negative-Y direction) so that
 * `targetPortraitKey` lands squarely at 0 degrees (front-center) after
 * completing at least `extraFullTurns` additional full revolutions.
 */
export function computeLandingRotationDeg(
  currentRotationDeg: number,
  targetPortraitKey: string,
  extraFullTurns: number = 2
): number {
  const targetIndex = getCarouselIndexForKey(targetPortraitKey);
  if (targetIndex < 0) {
    return currentRotationDeg;
  }

  const desiredMod = (((-targetIndex * CAROUSEL_STEP_ANGLE_DEG) % 360) + 360) % 360;
  const currentMod = ((currentRotationDeg % 360) + 360) % 360;
  const backwardDiff = ((currentMod - desiredMod) % 360 + 360) % 360;

  return currentRotationDeg - backwardDiff - Math.max(0, extraFullTurns) * 360;
}

/**
 * Determines which portrait key is currently closest to the front-center (0 deg)
 * for any given ring rotation angle.
 */
export function getFrontCardKey(ringRotationDeg: number): string {
  let bestIndex = 0;
  let bestAbsAngle = Infinity;

  for (let i = 0; i < CAROUSEL_CARD_COUNT; i += 1) {
    const absAngle = Math.abs(normalizeSignedAngle(getCardAngleDeg(i) + ringRotationDeg));
    if (absAngle < bestAbsAngle) {
      bestAbsAngle = absAngle;
      bestIndex = i;
    }
  }

  return CAROUSEL_PORTRAIT_KEYS[bestIndex];
}

/**
 * Smooth ease-out curve (power 3.5) for a calm, weighted clinical deceleration
 * over 2–3 seconds.
 */
export function easeOutCarousel(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3.5);
}

/**
 * Computes visual depth properties for a single card at a given ring rotation.
 * Keeps the front card crisp and prominent while receding side/back cards cleanly.
 */
export function computeCardVisualState(
  index: number,
  ringRotationDeg: number
): CarouselCardVisualState {
  const cardAngleDeg = getCardAngleDeg(index);
  const effectiveAngleDeg = normalizeSignedAngle(cardAngleDeg + ringRotationDeg);
  const rad = (effectiveAngleDeg * Math.PI) / 180;
  const cosVal = Math.cos(rad); // 1 at front, -1 at back
  const closeness = (cosVal + 1) / 2; // 0..1

  const isFront = Math.abs(effectiveAngleDeg) < 18;
  // Front card stays full opacity/contrast; side & rear cards recede smoothly in depth
  const opacity = isFront ? 1 : Number((0.24 + Math.pow(closeness, 1.35) * 0.72).toFixed(3));
  const brightness = isFront ? 1 : Number((0.86 + closeness * 0.14).toFixed(3));
  const saturation = isFront ? 1 : Number((0.68 + closeness * 0.32).toFixed(3));
  const zIndex = Math.round(closeness * 100);

  return {
    cardAngleDeg,
    effectiveAngleDeg,
    closeness,
    opacity,
    brightness,
    saturation,
    zIndex,
    isFront,
  };
}

/**
 * Returns responsive 3D ring dimensions sized to fit comfortably within
 * narrow mobile viewports (down to 320px) with zero horizontal overflow.
 */
export function getResponsiveCarouselMetrics(viewportWidth: number): CarouselResponsiveMetrics {
  if (viewportWidth < 400) {
    return {
      perspectivePx: 820,
      radiusPx: 118,
      cardWidthPx: 112,
      cardHeightPx: 150,
      stageHeightPx: 214,
    };
  }
  if (viewportWidth < 640) {
    return {
      perspectivePx: 920,
      radiusPx: 146,
      cardWidthPx: 132,
      cardHeightPx: 176,
      stageHeightPx: 244,
    };
  }
  if (viewportWidth < 900) {
    return {
      perspectivePx: 1050,
      radiusPx: 192,
      cardWidthPx: 158,
      cardHeightPx: 210,
      stageHeightPx: 282,
    };
  }
  return {
    perspectivePx: 1150,
    radiusPx: 226,
    cardWidthPx: 176,
    cardHeightPx: 235,
    stageHeightPx: 308,
  };
}
