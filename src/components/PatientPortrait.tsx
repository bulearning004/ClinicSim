import React, { useState, useEffect, useRef } from 'react';
import { User } from 'lucide-react';
import { getPatientPortraitAsset } from '../data/patientPortraits.js';
import { getInterviewPatientPortraitAsset } from '../data/interviewAssets.js';

export interface PatientPortraitProps {
  portraitKey?: string | null;
  patientName: string;
  isMotionActive?: boolean;
  /** Unique identifier of the active reply reveal (restarts clip from t=0 per reply). */
  motionSessionKey?: string | null;
  isAwaitingReply?: boolean;
  prefersReducedMotion?: boolean;
  variant?: 'briefing' | 'sidebar' | 'compact' | 'framed';
  /** Use 'interview' for the interview screen's PNG + MP4 pairs; 'default' for other screens. */
  mediaSet?: 'default' | 'interview';
  className?: string;
}

export const PatientPortrait: React.FC<PatientPortraitProps> = ({
  portraitKey,
  patientName,
  isMotionActive = false,
  motionSessionKey = null,
  isAwaitingReply = false,
  prefersReducedMotion = false,
  variant = 'sidebar',
  mediaSet = 'default',
  className = '',
}) => {
  const asset =
    mediaSet === 'interview'
      ? getInterviewPatientPortraitAsset(portraitKey)
      : getPatientPortraitAsset(portraitKey);

  const [imageFailed, setImageFailed] = useState(false);
  const [motionUnavailable, setMotionUnavailable] = useState(false);
  const [motionReady, setMotionReady] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const playAttemptIdRef = useRef<number>(0);
  const failedSourcesRef = useRef<number>(0);

  const availableMotionSources = [asset?.motionWebmSrc, asset?.motionMp4Src].filter(
    (src): src is string => Boolean(src)
  );

  const shouldMountVideo =
    !prefersReducedMotion &&
    !motionUnavailable &&
    !imageFailed &&
    availableMotionSources.length > 0;

  const shouldShowMotion = Boolean(isMotionActive) && shouldMountVideo;
  const isVideoVisible = shouldShowMotion && motionReady;

  // Keep live refs so async video events from stale replies or previous patients are always ignored
  const shouldShowMotionRef = useRef<boolean>(shouldShowMotion);
  shouldShowMotionRef.current = shouldShowMotion;
  const activePortraitKeyRef = useRef<string | null | undefined>(portraitKey);
  activePortraitKeyRef.current = portraitKey;

  // Track unmount and ensure full media teardown on leaving the interview or restarting
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      playAttemptIdRef.current += 1;
      const video = videoRef.current;
      if (video) {
        try {
          video.pause();
          video.currentTime = 0;
        } catch {
          // Ignore teardown reset errors
        }
      }
    };
  }, []);

  // Reset per-patient media state whenever the patient or media set changes
  useEffect(() => {
    playAttemptIdRef.current += 1;
    setImageFailed(false);
    setMotionUnavailable(false);
    setMotionReady(false);
    failedSourcesRef.current = 0;
  }, [portraitKey, mediaSet]);

  // Synchronize muted, playsInline looping video strictly with visible reply reveal
  useEffect(() => {
    const video = videoRef.current;
    const attemptId = ++playAttemptIdRef.current;

    if (!video || !shouldShowMotion) {
      setMotionReady(false);
      if (video) {
        try {
          video.loop = false;
          video.pause();
          if (video.readyState >= 1) {
            video.currentTime = 0;
          }
        } catch {
          // Ignore media reset errors when uninitialized
        }
      }
      return;
    }

    // Keep PNG visible underneath until this reply's playback is actually playing
    setMotionReady(false);
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.loop = true;

    try {
      if (video.readyState >= 1) {
        video.currentTime = 0;
      }
    } catch {
      // Ignore seek errors before metadata is ready
    }

    const startPlayback = async () => {
      try {
        await video.play();
        if (
          !isMountedRef.current ||
          playAttemptIdRef.current !== attemptId ||
          !shouldShowMotionRef.current ||
          activePortraitKeyRef.current !== portraitKey
        ) {
          try {
            video.pause();
            if (video.readyState >= 1) {
              video.currentTime = 0;
            }
          } catch {
            // Ignore stale cleanup error
          }
          return;
        }
        if (!video.paused && !video.ended && video.readyState >= 2) {
          setMotionReady(true);
        }
      } catch (err: any) {
        if (
          !isMountedRef.current ||
          playAttemptIdRef.current !== attemptId ||
          activePortraitKeyRef.current !== portraitKey
        ) {
          return;
        }
        setMotionReady(false);
        const errName = typeof err?.name === 'string' ? err.name : '';
        if (video.error || errName === 'NotSupportedError') {
          setMotionUnavailable(true);
        }
      }
    };

    startPlayback();

    return () => {
      playAttemptIdRef.current += 1;
      try {
        video.loop = false;
        video.pause();
        if (video.readyState >= 1) {
          video.currentTime = 0;
        }
      } catch {
        // Ignore cleanup reset errors
      }
    };
  }, [shouldShowMotion, motionSessionKey, portraitKey, mediaSet]);

  const handleVideoPlaying = () => {
    const video = videoRef.current;
    if (
      !isMountedRef.current ||
      !shouldShowMotionRef.current ||
      activePortraitKeyRef.current !== portraitKey ||
      !video ||
      video.paused
    ) {
      return;
    }
    setMotionReady(true);
  };

  const handleSourceError = () => {
    if (!isMountedRef.current || activePortraitKeyRef.current !== portraitKey) return;
    failedSourcesRef.current += 1;
    if (failedSourcesRef.current >= availableMotionSources.length) {
      setMotionUnavailable(true);
      setMotionReady(false);
    }
  };

  const handleVideoError = () => {
    if (!isMountedRef.current || activePortraitKeyRef.current !== portraitKey) return;
    setMotionUnavailable(true);
    setMotionReady(false);
  };

  const sizeClasses =
    variant === 'framed'
      ? 'w-full h-full'
      : variant === 'briefing'
        ? 'w-36 h-48 sm:w-44 sm:h-56 rounded-2xl border border-slate-200/80'
        : variant === 'compact'
          ? 'w-14 h-16 rounded-xl border border-slate-200/80'
          : 'w-full aspect-[4/3] rounded-xl border border-slate-200/80';

  const mediaFitClass =
    mediaSet === 'interview' ? 'object-cover object-center' : 'object-cover object-top';

  const statusText = isAwaitingReply ? 'กำลังตอบ…' : null;

  return (
    <div
      data-portrait-key={portraitKey || 'unknown'}
      data-portrait-media-set={mediaSet}
      data-motion-active={isVideoVisible ? 'true' : 'false'}
      className={`relative overflow-hidden ${
        variant === 'framed' ? 'bg-[#0b3e4a]' : 'bg-slate-100'
      } shrink-0 ${sizeClasses} ${className}`}
    >
      {/* Layer 1 (always underneath): Static resting patient portrait PNG/WebP */}
      {asset && !imageFailed ? (
        <img
          data-testid="patient-portrait-still"
          src={asset.staticSrc}
          alt={`ภาพผู้ป่วยจำลอง ${patientName}`}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImageFailed(true)}
          className={`w-full h-full ${mediaFitClass} select-none`}
        />
      ) : (
        <div
          role="img"
          aria-label={`ภาพแทนผู้ป่วยจำลอง ${patientName}`}
          className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50/70 to-slate-200/80 text-slate-500 p-2 text-center"
        >
          <div className="w-10 h-10 rounded-full bg-white/90 border border-slate-200 flex items-center justify-center shadow-2xs">
            <User className="w-5 h-5 text-slate-500" />
          </div>
          {variant !== 'compact' && (
            <span className="mt-2 text-[11px] font-medium text-slate-600 line-clamp-1">
              {patientName}
            </span>
          )}
        </div>
      )}

      {/* Layer 2: Muted playsInline video shown ONLY once actively playing during visible reply reveal */}
      {shouldMountVideo && asset && (
        <video
          key={`${mediaSet}:${portraitKey ?? 'none'}`}
          ref={videoRef}
          data-testid="patient-portrait-video"
          muted
          playsInline
          loop={shouldShowMotion}
          preload="auto"
          poster={asset.staticSrc}
          aria-hidden="true"
          onPlaying={handleVideoPlaying}
          onError={handleVideoError}
          className={`absolute inset-0 w-full h-full ${mediaFitClass} pointer-events-none select-none ${
            isVideoVisible ? 'opacity-100 visible' : 'opacity-0 invisible'
          }`}
        >
          {asset.motionWebmSrc && (
            <source src={asset.motionWebmSrc} type="video/webm" onError={handleSourceError} />
          )}
          {asset.motionMp4Src && (
            <source src={asset.motionMp4Src} type="video/mp4" onError={handleSourceError} />
          )}
        </video>
      )}

      {/* Subtle resting awaiting status badge on non-compact portrait */}
      {statusText && variant !== 'compact' && (
        <div className="absolute bottom-2 left-2 right-2 flex justify-center pointer-events-none z-10">
          <span className="inline-flex items-center gap-1.5 bg-[#052932]/85 backdrop-blur-xs text-[#FFF6DC] border border-[#F2D591]/35 px-2.5 py-1 rounded-full text-[11px] font-medium shadow-xs">
            <span>{statusText}</span>
          </span>
        </div>
      )}
    </div>
  );
};
