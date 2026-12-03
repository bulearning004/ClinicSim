import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { MusicToggleButton } from './MusicToggleButton.js';

export const CLINIC_VIDEO_SRC = '/assets/landing/menu-idle.mp4';
export const CLINIC_SCENE_SRC = '/assets/landing/clinic-scene.webp';
export const LOGO_CUTOUT_SRC = '/assets/landing/clinic-logo.webp';
export const EMPHASIS_RAYS_SRC = '/assets/landing/emphasis-rays.webp';

interface LandingViewProps {
  onStart: () => void;
  isLoading: boolean;
  prefersReducedMotion?: boolean;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onStart,
  isLoading,
  prefersReducedMotion = false,
}) => {
  const [videoError, setVideoError] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [raysError, setRaysError] = useState(false);
  const [sceneError, setSceneError] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const shouldRenderVideo = !prefersReducedMotion && !videoError;

  // Keep clinic background video strictly silent and pause/resume cleanly on tab visibility change
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldRenderVideo) return;

    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;

    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      video.play().catch(() => {
        // Autoplay fallback: poster frame remains cleanly visible
      });
    }

    const handleVisibilityChange = () => {
      const el = videoRef.current;
      if (!el) return;

      if (document.visibilityState === 'hidden') {
        el.pause();
      } else if (document.visibilityState === 'visible') {
        el.muted = true;
        el.volume = 0;
        el.play().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      video.pause();
    };
  }, [shouldRenderVideo]);

  const sceneAnimClass = prefersReducedMotion ? '' : 'landing-scene-enter';
  const titleAnimClass = prefersReducedMotion ? '' : 'landing-title-enter';
  const logoFloatClass = prefersReducedMotion ? '' : 'landing-logo-float';
  const raysAnimClass = prefersReducedMotion ? '' : 'landing-rays-enter';
  const raysAccentClass = prefersReducedMotion ? '' : 'landing-rays-accent';
  const ctaAnimClass = prefersReducedMotion ? '' : 'landing-cta-enter';

  return (
    <section
      data-testid="game-menu-landing"
      aria-label="หน้าแรก ClinSim AI"
      className="relative flex-1 w-full bg-[#083945] text-white overflow-y-auto overflow-x-hidden flex flex-col lg:flex-row"
    >
      {/* Single Responsive Clinic Scene Layer: Looping Muted Video on normal motion, Still Poster/Fallback on reduced motion or error */}
      <div
        className={`relative lg:absolute lg:inset-0 w-full h-[42vh] min-h-[220px] max-h-[340px] sm:h-[46vh] lg:h-full lg:max-h-none shrink-0 overflow-hidden bg-[#083945] pointer-events-none select-none ${sceneAnimClass}`}
        aria-hidden="true"
      >
        {shouldRenderVideo ? (
          <video
            ref={videoRef}
            data-testid="landing-clinic-video"
            src={CLINIC_VIDEO_SRC}
            poster={CLINIC_SCENE_SRC}
            muted
            loop
            playsInline
            autoPlay
            preload="metadata"
            onError={() => setVideoError(true)}
            className="w-full h-full object-cover object-[76%_22%] sm:object-[72%_20%] lg:object-right"
          />
        ) : !sceneError ? (
          <img
            data-testid="landing-clinic-still"
            src={CLINIC_SCENE_SRC}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setSceneError(true)}
            className="w-full h-full object-cover object-[76%_22%] sm:object-[72%_20%] lg:object-right"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#083945] via-[#0b4754] to-[#062830]" />
        )}

        {/* Mobile bottom gradient fade into the dedicated dark teal menu area */}
        <div
          className="lg:hidden absolute inset-x-0 bottom-0 h-20 pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, #083945 0%, rgba(8, 57, 69, 0.72) 48%, rgba(8, 57, 69, 0) 100%)',
          }}
        />

        {/* Desktop seamless dark teal blend strictly over the left wall zone without covering characters */}
        <div
          className="hidden lg:block absolute inset-y-0 left-0 w-[36%] xl:w-[39%] max-w-[560px] pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, #083945 0%, rgba(8, 57, 69, 0.92) 52%, rgba(8, 57, 69, 0.35) 80%, rgba(8, 57, 69, 0) 100%)',
          }}
        />
      </div>

      {/* Menu Column: Positioned in the left dark-teal area on desktop, dedicated teal area below art on mobile */}
      <div className="relative z-10 flex-1 lg:flex-none w-full lg:w-[35%] xl:w-[36%] lg:max-w-[460px] bg-[#083945] lg:bg-transparent flex flex-col items-center lg:items-start justify-center px-6 pt-2 pb-8 sm:px-10 lg:py-10 lg:pl-7 xl:pl-14 lg:pr-4">
        <div className="w-full max-w-[340px] sm:max-w-[380px] lg:max-w-[310px] xl:max-w-[390px] flex flex-col items-center lg:items-start text-center lg:text-left space-y-6 sm:space-y-7">
          {/* Animated Title Stack: Logo PNG and Yellow Rays kept strictly on separate layers */}
          <div className={`relative w-full max-w-[290px] sm:max-w-[340px] lg:max-w-[285px] xl:max-w-[375px] ${titleAnimClass}`}>
            {/* Layer A: Yellow emphasis rays on its own independent accent timing */}
            {!raysError && (
              <div
                data-testid="landing-rays-layer"
                aria-hidden="true"
                className={`pointer-events-none select-none absolute -top-4 -left-3 sm:-top-5 sm:-left-4 w-10 sm:w-12 ${raysAnimClass}`}
              >
                <img
                  src={EMPHASIS_RAYS_SRC}
                  alt=""
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => setRaysError(true)}
                  className={`w-full h-auto block drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)] ${raysAccentClass}`}
                />
              </div>
            )}

            {/* Layer B: ClinSim AI 3D logo cutout with subtle 4.5s idle float after entrance */}
            <div data-testid="landing-logo-layer" className={logoFloatClass}>
              {!logoError ? (
                <h1 className="m-0">
                  <span className="sr-only">ClinSim AI</span>
                  <img
                    src={LOGO_CUTOUT_SRC}
                    alt="ClinSim AI"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => setLogoError(true)}
                    className="w-full h-auto block select-none drop-shadow-[0_14px_24px_rgba(3,24,30,0.48)]"
                  />
                </h1>
              ) : (
                <h1
                  data-testid="landing-html-title-fallback"
                  className="font-extrabold tracking-tight leading-none select-none"
                >
                  <span
                    className="block text-5xl sm:text-6xl text-[#FFE1B3]"
                    style={{
                      textShadow:
                        '0 5px 0 #05262E, 0 10px 22px rgba(2, 18, 22, 0.55)',
                    }}
                  >
                    ClinSim
                  </span>
                  <span
                    className="block text-4xl sm:text-5xl text-[#FF6B2B] mt-1 lg:pl-1"
                    style={{
                      textShadow:
                        '0 4px 0 #7A2304, 0 8px 18px rgba(2, 18, 22, 0.5)',
                    }}
                  >
                    AI
                  </span>
                </h1>
              )}
            </div>
          </div>

          {/* Primary CTA Layer: Real Yellow HTML Button + Queue Caption + Independent Music Toggle */}
          <div className={`w-full max-w-[300px] sm:max-w-[320px] lg:max-w-[265px] xl:max-w-[315px] flex flex-col items-center lg:items-start space-y-3 ${ctaAnimClass}`}>
            <button
              id="start-simulation-btn"
              type="button"
              onClick={onStart}
              disabled={isLoading}
              aria-label={isLoading ? 'พยาบาลกำลังเรียกคิวถัดไป' : 'เริ่มเวรตรวจ'}
              className="group relative w-full min-h-[60px] sm:min-h-[66px] px-8 py-2.5 rounded-full bg-gradient-to-b from-[#FFF066] via-[#FFCA14] to-[#FFA600] text-[#1C1400] tracking-normal border-2 border-[#FFF6B3] shadow-[-4px_6px_0_#DF4E08,0_14px_28px_rgba(2,20,26,0.48)] hover:brightness-105 hover:-translate-y-0.5 active:translate-y-[4px] active:shadow-[-2px_2px_0_#DF4E08,0_6px_14px_rgba(2,20,26,0.4)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFF3A1] focus-visible:ring-offset-4 focus-visible:ring-offset-[#083945] transition-transform duration-150 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed disabled:hover:translate-y-0 flex items-center justify-center gap-2.5 whitespace-nowrap"
            >
              {/* Single highlight sweep clipped strictly to the yellow button face */}
              {!prefersReducedMotion && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
                >
                  <span
                    className="landing-cta-sheen absolute inset-y-0 left-0 w-1/3"
                    style={{
                      background:
                        'linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.72) 50%, rgba(255,255,255,0) 100%)',
                    }}
                  />
                </span>
              )}

              <span className="relative z-10 inline-flex items-center justify-center gap-2.5">
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                    <span className="font-bold text-base sm:text-lg">พยาบาลกำลังเรียกคิวถัดไป…</span>
                  </>
                ) : (
                  <span className="landing-start-label block text-center whitespace-nowrap">
                    เริ่มเวรตรวจ
                  </span>
                )}
              </span>
            </button>

            <p className="text-xs sm:text-sm text-teal-100/90 font-normal px-1">
              พยาบาลจะเรียกผู้ป่วยตามคิว
            </p>

            {/* Shared accessible Thai background music toggle (independently available even under reduced motion) */}
            <div className="pt-1 flex flex-col items-center lg:items-start">
              <MusicToggleButton
                id="landing-music-toggle-btn"
                variant="landing"
                alignError="left"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
