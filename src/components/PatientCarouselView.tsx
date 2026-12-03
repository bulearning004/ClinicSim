import React, { useEffect, useRef, useState } from 'react';
import { FastForward, RotateCcw, UserRound } from 'lucide-react';
import { CAROUSEL_PORTRAIT_LIST } from '../data/patientPortraits.js';
import { formatNurseCall } from '../utils/patientCall.js';
import {
  computeCardVisualState,
  computeLandingRotationDeg,
  easeOutCarousel,
  getCarouselIndexForKey,
  getResponsiveCarouselMetrics,
  CarouselResponsiveMetrics,
} from '../utils/carouselMath.js';

export const CAROUSEL_EASE_DURATION_MS = 2450;
export const CAROUSEL_HOLD_DURATION_MS = 650;
const IDLE_SPIN_DEG_PER_SEC = -160;

type CarouselPhase = 'SPINNING' | 'EASING' | 'HOLDING';

interface PatientCarouselViewProps {
  /** Server-selected opaque portraitKey once POST /api/simulation/start succeeds, or null while pending. */
  targetPortraitKey: string | null;
  /** Server-returned patient display name, revealed only once the front portrait settles during hold. */
  patientDisplayName: string | null;
  prefersReducedMotion: boolean;
  /** Called automatically after ease-out + centered hold, or when reduced-motion/unknown key bypasses animation. */
  onComplete: () => void;
  /** Called when the learner clicks "ข้ามแอนิเมชัน" once a patient has been selected. */
  onSkip: () => void;
  /** Cancels and returns to the landing screen. */
  onReset: () => void;
}

export const PatientCarouselView: React.FC<PatientCarouselViewProps> = ({
  targetPortraitKey,
  patientDisplayName,
  prefersReducedMotion,
  onComplete,
  onSkip,
  onReset,
}) => {
  const [ringRotationDeg, setRingRotationDeg] = useState<number>(0);
  const [phase, setPhase] = useState<CarouselPhase>('SPINNING');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [metrics, setMetrics] = useState<CarouselResponsiveMetrics>(() =>
    getResponsiveCarouselMetrics(typeof window !== 'undefined' ? window.innerWidth : 1024)
  );

  const ringRotationRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const finishedRef = useRef<boolean>(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const cancelAllTimers = () => {
    if (rafIdRef.current !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (holdTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  // Track responsive viewport width so narrow mobile screens never overflow horizontally
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      setMetrics(getResponsiveCarouselMetrics(window.innerWidth));
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Drive smooth continuous spin while awaiting server selection, then ease out onto targetPortraitKey
  useEffect(() => {
    if (typeof window === 'undefined') return;

    finishedRef.current = false;
    cancelAllTimers();

    // If reduced motion is enabled and patient is already selected, open briefing immediately
    if (prefersReducedMotion && targetPortraitKey) {
      finishedRef.current = true;
      onCompleteRef.current();
      return;
    }

    // Phase 1: Waiting for POST /api/simulation/start response — rotate smoothly
    if (!targetPortraitKey) {
      setPhase('SPINNING');
      let lastTime = performance.now();

      const tickSpin = (now: number) => {
        if (finishedRef.current) return;
        const dtSec = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
        lastTime = now;

        const nextAngle = ringRotationRef.current + IDLE_SPIN_DEG_PER_SEC * dtSec;
        ringRotationRef.current = nextAngle;
        setRingRotationDeg(nextAngle);

        rafIdRef.current = window.requestAnimationFrame(tickSpin);
      };

      rafIdRef.current = window.requestAnimationFrame(tickSpin);
      return () => cancelAllTimers();
    }

    // Fallback: if server returned an unmapped portrait key, proceed directly to briefing
    if (getCarouselIndexForKey(targetPortraitKey) < 0) {
      finishedRef.current = true;
      onCompleteRef.current();
      return;
    }

    // Phase 2: Server selected patient — ease out over ~2.45s to land front-center on targetPortraitKey
    const startAngle = ringRotationRef.current;
    const landingAngle = computeLandingRotationDeg(startAngle, targetPortraitKey, 2);
    const startTime = performance.now();
    setPhase('EASING');

    const tickEase = (now: number) => {
      if (finishedRef.current) return;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / CAROUSEL_EASE_DURATION_MS);
      const eased = easeOutCarousel(progress);
      const nextAngle = startAngle + (landingAngle - startAngle) * eased;

      ringRotationRef.current = nextAngle;
      setRingRotationDeg(nextAngle);

      if (progress < 1) {
        rafIdRef.current = window.requestAnimationFrame(tickEase);
        return;
      }

      // Phase 3: Lock cleanly on exact front-center portrait, hold briefly, then open briefing
      rafIdRef.current = null;
      ringRotationRef.current = landingAngle;
      setRingRotationDeg(landingAngle);
      setPhase('HOLDING');

      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        if (!finishedRef.current) {
          finishedRef.current = true;
          onCompleteRef.current();
        }
      }, CAROUSEL_HOLD_DURATION_MS);
    };

    rafIdRef.current = window.requestAnimationFrame(tickEase);

    return () => {
      cancelAllTimers();
    };
  }, [targetPortraitKey, prefersReducedMotion]);

  const handleSkipClick = () => {
    if (!targetPortraitKey || finishedRef.current) return;
    finishedRef.current = true;
    cancelAllTimers();
    onSkip();
  };

  const handleResetClick = () => {
    finishedRef.current = true;
    cancelAllTimers();
    onReset();
  };

  const handleImageError = (portraitKey: string) => {
    setFailedImages((prev) => (prev[portraitKey] ? prev : { ...prev, [portraitKey]: true }));
  };

  const isSelectedAvailable = Boolean(targetPortraitKey);
  const isHolding = phase === 'HOLDING';
  const nurseCallText = isHolding && patientDisplayName ? formatNurseCall(patientDisplayName) : null;

  return (
    <div
      data-testid="patient-carousel-view"
      data-carousel-phase={phase}
      className="flex-1 w-full overflow-y-auto overflow-x-hidden bg-slate-50 px-4 py-6 sm:p-8 flex flex-col items-center justify-center"
    >
      <div className="w-full max-w-3xl bg-white rounded-3xl border border-slate-200 shadow-xs px-4 py-6 sm:p-8 my-auto flex flex-col items-center space-y-6 overflow-hidden">
        {/* Heading — Thai clinic waiting room & nurse call */}
        <div className="text-center space-y-2 max-w-lg min-h-[72px] flex flex-col items-center justify-center">
          <h2 className="text-lg sm:text-2xl font-bold text-slate-900 tracking-tight text-balance">
            ห้องพักรอตรวจ
          </h2>
          {nurseCallText ? (
            <p
              data-testid="carousel-nurse-call"
              aria-live="assertive"
              className="text-sm sm:text-base font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 rounded-xl px-4 py-1.5"
            >
              {nurseCallText}
            </p>
          ) : (
            <p
              data-testid="carousel-queue-status"
              aria-live="polite"
              className="text-xs sm:text-sm text-slate-500"
            >
              พยาบาลกำลังเรียกคิวถัดไป…
            </p>
          )}
        </div>

        {/* Non-interactive 3D Perspective Portrait Ring Stage */}
        <div
          aria-label="ห้องพักรอตรวจ"
          className="relative w-full overflow-hidden flex items-center justify-center pointer-events-none select-none touch-pan-y"
          style={{
            height: `${metrics.stageHeightPx}px`,
            perspective: `${metrics.perspectivePx}px`,
            perspectiveOrigin: '50% 48%',
          }}
        >
          {/* Soft grounded studio floor shadow beneath the front portrait */}
          <div
            aria-hidden="true"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/10 blur-xl transition-opacity duration-300"
            style={{
              width: `${Math.round(metrics.cardWidthPx * 1.15)}px`,
              height: '22px',
              opacity: isHolding ? 0.95 : 0.65,
            }}
          />

          {/* 3D Ring Container */}
          <div
            data-carousel-ring="true"
            data-ring-rotation={ringRotationDeg.toFixed(2)}
            className="relative"
            style={{
              width: `${metrics.cardWidthPx}px`,
              height: `${metrics.cardHeightPx}px`,
              transformStyle: 'preserve-3d',
              transform: `translateZ(${-metrics.radiusPx}px) rotateY(${ringRotationDeg}deg)`,
              willChange: 'transform',
            }}
          >
            {CAROUSEL_PORTRAIT_LIST.map((asset, index) => {
              const visual = computeCardVisualState(index, ringRotationDeg);
              const isCenteredSelected = isHolding && targetPortraitKey === asset.key;
              const hasImgError = Boolean(failedImages[asset.key]);

              return (
                <div
                  key={asset.key}
                  data-carousel-card={asset.key}
                  data-carousel-front={visual.isFront ? 'true' : 'false'}
                  className={`absolute inset-0 rounded-2xl overflow-hidden bg-slate-100 border transition-colors duration-200 ${
                    isCenteredSelected
                      ? 'border-blue-600 ring-2 ring-blue-500/35 shadow-xl'
                      : visual.isFront
                        ? 'border-slate-300 shadow-lg'
                        : 'border-slate-200/80 shadow-sm'
                  }`}
                  style={{
                    transform: `rotateY(${visual.cardAngleDeg}deg) translateZ(${metrics.radiusPx}px)`,
                    backfaceVisibility: 'visible',
                    opacity: visual.opacity,
                    filter: visual.isFront
                      ? 'none'
                      : `brightness(${visual.brightness}) saturate(${visual.saturation})`,
                    zIndex: visual.zIndex,
                    willChange: 'transform, opacity',
                  }}
                >
                  {!hasImgError ? (
                    <img
                      src={asset.staticSrc}
                      alt="ภาพผู้ป่วยจำลอง"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onError={() => handleImageError(asset.key)}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div
                      data-portrait-fallback={asset.key}
                      className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-slate-100 via-blue-50/60 to-slate-200/90 text-slate-400"
                    >
                      <div className="w-14 h-14 rounded-full bg-white/90 border border-slate-200 flex items-center justify-center shadow-2xs">
                        <UserRound className="w-7 h-7 text-slate-500" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Row: Reset + "ข้ามแอนิเมชัน" (only rendered once server selects a patient) */}
        <div className="w-full pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
          <button
            id="carousel-reset-btn"
            type="button"
            onClick={handleResetClick}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>กลับหน้าเริ่มต้น</span>
          </button>

          <div className="w-full sm:w-auto flex justify-end min-h-[44px]">
            {isSelectedAvailable && (
              <button
                id="skip-carousel-btn"
                type="button"
                onClick={handleSkipClick}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>ข้ามแอนิเมชัน</span>
                <FastForward className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
