import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  Loader2,
  Play,
  Volume2,
} from 'lucide-react';
import { PublicPatientData } from '../types.js';
import {
  NormalizedRectPct,
  WAITING_LOOP_CLIP_LAYOUT,
  WAITING_ROOM_LOOP_VIDEO_SRC,
  getPatientCallClipLayout,
} from '../data/waitingRoomVideos.js';
import {
  INTERVIEW_ASSETS,
  getInterviewPatientPortraitAsset,
} from '../data/interviewAssets.js';
import { useBackgroundMusic } from '../context/BackgroundMusicContext.js';
import { MusicToggleButton } from './MusicToggleButton.js';

export type WaitingRoomPhase =
  | 'IDLE'
  | 'REQUESTING'
  | 'PLAYING_CALL'
  | 'PLAYBACK_BLOCKED'
  | 'CALL_ERROR';

interface WaitingRoomViewProps {
  /** Assigned patient once POST /api/simulation/start resolves, or null while waiting. */
  assignedPatient: PublicPatientData | null;
  /** Session token returned by POST /api/simulation/start for the assigned patient. */
  sessionToken: string | null;
  /** True while POST /api/simulation/start is in flight. */
  isRequestingCase: boolean;
  /** Whether the user prefers reduced motion. */
  prefersReducedMotion?: boolean;
  /** Called when the learner clicks "เรียกคนไข้ตามคิว". */
  onCallNextPatient: () => void;
  /** Called once when the nurse-call clip finishes (or via media-error fallback) to enter interview. */
  onEnterInterview: (sessionToken: string) => void;
  /** Returns cleanly to the landing screen. */
  onBackToLanding: () => void;
}

function toRectStyle(bounds: NormalizedRectPct): React.CSSProperties {
  return {
    left: `${bounds.left}%`,
    top: `${bounds.top}%`,
    width: `${bounds.width}%`,
    height: `${bounds.height}%`,
  };
}

export const WaitingRoomView: React.FC<WaitingRoomViewProps> = ({
  assignedPatient,
  sessionToken,
  isRequestingCase,
  prefersReducedMotion = false,
  onCallNextPatient,
  onEnterInterview,
  onBackToLanding,
}) => {
  const { setDucked } = useBackgroundMusic();

  const [waitingLoopError, setWaitingLoopError] = useState(false);
  const [playbackBlocked, setPlaybackBlocked] = useState(false);
  const [callMediaError, setCallMediaError] = useState(false);
  const [callVideoReady, setCallVideoReady] = useState(false);

  const waitingVideoRef = useRef<HTMLVideoElement | null>(null);
  const callVideoRef = useRef<HTMLVideoElement | null>(null);
  const enteredTokenRef = useRef<string | null>(null);
  const playAttemptIdRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);
  const onEnterInterviewRef = useRef(onEnterInterview);
  onEnterInterviewRef.current = onEnterInterview;
  const setDuckedRef = useRef(setDucked);
  setDuckedRef.current = setDucked;

  const callClipLayout = assignedPatient
    ? getPatientCallClipLayout(assignedPatient.portraitKey)
    : null;
  const callVideoSrc = callClipLayout?.src ?? null;
  const hasAssignedCase = Boolean(assignedPatient && sessionToken);
  const isShowingCallClip = hasAssignedCase && Boolean(callVideoSrc) && !callMediaError;
  const isCallClipVisible = isShowingCallClip && callVideoReady;

  const activeClipLayout = isCallClipVisible && callClipLayout
    ? callClipLayout
    : WAITING_LOOP_CLIP_LAYOUT;

  const phase: WaitingRoomPhase = !hasAssignedCase
    ? isRequestingCase
      ? 'REQUESTING'
      : 'IDLE'
    : callMediaError || !callVideoSrc
      ? 'CALL_ERROR'
      : playbackBlocked
        ? 'PLAYBACK_BLOCKED'
        : 'PLAYING_CALL';

  // Track mount lifecycle, restore music ducking, and clean up all media playback on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      playAttemptIdRef.current += 1;
      setDuckedRef.current(false);
      const waitEl = waitingVideoRef.current;
      if (waitEl) {
        waitEl.pause();
      }
      const callEl = callVideoRef.current;
      if (callEl) {
        callEl.pause();
        callEl.removeAttribute('src');
        callEl.load();
      }
    };
  }, []);

  // Reset per-case media flags whenever the assigned session token changes
  useEffect(() => {
    enteredTokenRef.current = null;
    setPlaybackBlocked(false);
    setCallVideoReady(false);
    setCallMediaError(Boolean(assignedPatient && !callVideoSrc));
    if (!assignedPatient || !callVideoSrc) {
      setDuckedRef.current(false);
    }
  }, [sessionToken, assignedPatient, callVideoSrc]);

  // Preload the assigned patient's interview still portrait and backdrop while the call clip plays
  useEffect(() => {
    if (!assignedPatient || typeof window === 'undefined') return;
    const portraitAsset = getInterviewPatientPortraitAsset(assignedPatient.portraitKey);
    const urls = [portraitAsset?.staticSrc, INTERVIEW_ASSETS.background].filter(
      (src): src is string => Boolean(src)
    );
    const preloaders = urls.map((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      return img;
    });
    return () => {
      preloaders.forEach((img) => {
        img.onload = null;
        img.onerror = null;
      });
    };
  }, [assignedPatient]);

  // Manage muted looping waiting-room background video; keep it visible & running until the call clip is ready to show
  useEffect(() => {
    const waitEl = waitingVideoRef.current;
    if (!waitEl) return;

    waitEl.muted = true;
    waitEl.defaultMuted = true;
    waitEl.volume = 0;

    if (isCallClipVisible) {
      waitEl.pause();
      return;
    }

    if (!waitingLoopError && typeof document !== 'undefined' && document.visibilityState === 'visible') {
      waitEl.play().catch(() => {
        // Keep video frame visible even if autoplay is restricted
      });
    }

    const handleVisibility = () => {
      const el = waitingVideoRef.current;
      if (!el || isCallClipVisible) return;
      if (document.visibilityState === 'hidden') {
        el.pause();
      } else if (document.visibilityState === 'visible' && !waitingLoopError) {
        el.muted = true;
        el.volume = 0;
        el.play().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isCallClipVisible, waitingLoopError]);

  // Start the selected audible nurse-call clip once the server returns publicPatient + sessionToken
  useEffect(() => {
    if (!hasAssignedCase || !callVideoSrc || !sessionToken) return;

    const callEl = callVideoRef.current;
    if (!callEl) return;

    const attemptId = ++playAttemptIdRef.current;
    setPlaybackBlocked(false);
    setCallMediaError(false);

    callEl.loop = false;
    callEl.muted = false;
    callEl.defaultMuted = false;
    callEl.volume = 1;
    callEl.currentTime = 0;

    const startPlayback = async () => {
      try {
        await callEl.play();
        if (!isMountedRef.current || playAttemptIdRef.current !== attemptId) {
          callEl.pause();
          return;
        }
        setPlaybackBlocked(false);
        if (callEl.readyState >= 2) {
          setCallVideoReady(true);
        }
        if (enteredTokenRef.current !== sessionToken && !callEl.ended) {
          setDuckedRef.current(true);
        }
      } catch (err: any) {
        if (!isMountedRef.current || playAttemptIdRef.current !== attemptId) {
          return;
        }
        setDuckedRef.current(false);
        const errName = typeof err?.name === 'string' ? err.name : '';
        if (callEl.error || errName === 'NotSupportedError') {
          setCallMediaError(true);
        } else {
          setPlaybackBlocked(true);
        }
      }
    };

    void startPlayback();

    const handleVisibility = () => {
      const el = callVideoRef.current;
      if (!el || !isMountedRef.current || playAttemptIdRef.current !== attemptId) return;
      if (document.visibilityState === 'hidden') {
        el.pause();
        setDuckedRef.current(false);
      } else if (
        document.visibilityState === 'visible' &&
        enteredTokenRef.current !== sessionToken &&
        !el.ended
      ) {
        el.play()
          .then(() => {
            if (
              isMountedRef.current &&
              playAttemptIdRef.current === attemptId &&
              enteredTokenRef.current !== sessionToken &&
              !el.ended
            ) {
              setDuckedRef.current(true);
            }
          })
          .catch(() => {
            if (isMountedRef.current && playAttemptIdRef.current === attemptId) {
              setDuckedRef.current(false);
              setPlaybackBlocked(true);
            }
          });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      playAttemptIdRef.current += 1;
      document.removeEventListener('visibilitychange', handleVisibility);
      callEl.pause();
      setDuckedRef.current(false);
    };
  }, [hasAssignedCase, callVideoSrc, sessionToken]);

  const completeToInterviewOnce = (targetToken: string | null) => {
    if (!targetToken || !isMountedRef.current) return;
    if (enteredTokenRef.current === targetToken) return;
    enteredTokenRef.current = targetToken;

    // Restore background music smoothly (no-op if user turned music off during the call)
    setDuckedRef.current(false);

    // Pause videos while keeping the call clip's final frame painted until interview view mounts
    const waitEl = waitingVideoRef.current;
    if (waitEl) waitEl.pause();
    const callEl = callVideoRef.current;
    if (callEl) callEl.pause();

    onEnterInterviewRef.current(targetToken);
  };

  const handleManualPlayCallClip = async () => {
    const callEl = callVideoRef.current;
    if (!callEl || !sessionToken || !callVideoSrc) return;

    const attemptId = ++playAttemptIdRef.current;
    callEl.muted = false;
    callEl.volume = 1;
    try {
      await callEl.play();
      if (!isMountedRef.current || playAttemptIdRef.current !== attemptId) {
        callEl.pause();
        return;
      }
      setPlaybackBlocked(false);
      if (callEl.readyState >= 2) {
        setCallVideoReady(true);
      }
      if (enteredTokenRef.current !== sessionToken && !callEl.ended) {
        setDuckedRef.current(true);
      }
    } catch {
      if (!isMountedRef.current || playAttemptIdRef.current !== attemptId) return;
      setDuckedRef.current(false);
      if (callEl.error) {
        setCallMediaError(true);
      } else {
        setPlaybackBlocked(true);
      }
    }
  };

  const handleCallVideoLoadedData = () => {
    if (!isMountedRef.current || !hasAssignedCase) return;
    setCallVideoReady(true);
  };

  const handleCallVideoPlaying = () => {
    if (!isMountedRef.current || !hasAssignedCase) return;
    setCallVideoReady(true);
    if (enteredTokenRef.current !== sessionToken) {
      setDuckedRef.current(true);
    }
  };

  const handleCallVideoEnded = () => {
    if (!sessionToken || !hasAssignedCase) return;
    completeToInterviewOnce(sessionToken);
  };

  const handleCallVideoError = () => {
    if (!isMountedRef.current || !hasAssignedCase) return;
    setDuckedRef.current(false);
    setPlaybackBlocked(false);
    setCallVideoReady(false);
    setCallMediaError(true);
  };

  const handleBackClick = () => {
    playAttemptIdRef.current += 1;
    setDuckedRef.current(false);
    if (waitingVideoRef.current) waitingVideoRef.current.pause();
    if (callVideoRef.current) callVideoRef.current.pause();
    onBackToLanding();
  };

  const isCallActionable = phase === 'IDLE' && !waitingLoopError;
  const shouldCoverBakedCallArtwork =
    Boolean(activeClipLayout.callButtonBounds) &&
    (phase === 'REQUESTING' || phase === 'PLAYING_CALL');

  return (
    <section
      data-testid="waiting-room-view"
      data-waiting-phase={phase}
      aria-label="ห้องพักรอตรวจ"
      className="relative flex-1 w-full h-full min-h-0 bg-[#052A32] text-white overflow-hidden"
    >
      {/* Shared Music Toggle — placed cleanly in top-right corner, well away from bottom video hit areas */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-5 z-30">
        <MusicToggleButton
          id="waiting-room-music-toggle-btn"
          variant="floating"
          alignError="right"
        />
      </div>

      {/* Container-sized stage ensuring exact 16:9 contain fit on both desktop & mobile without letterbox drift */}
      <div
        className="absolute inset-0 sm:inset-3 lg:inset-5 flex items-center justify-center"
        style={{ containerType: 'size' }}
      >
        {/* Shared Exact 16:9 Frame for Video + Normalized Hit-Area Overlay */}
        <div
          data-testid="waiting-room-video-frame"
          className="relative bg-[#073139] sm:rounded-2xl overflow-hidden shadow-2xl select-none"
          style={{
            width: 'min(100cqw, calc(100cqh * 16 / 9))',
            height: 'min(100cqh, calc(100cqw * 9 / 16))',
          }}
        >
          {/* Layer 1: Muted Looping Waiting Room Video (stays visible until call clip decodes its first frame) */}
          {!waitingLoopError ? (
            <video
              ref={waitingVideoRef}
              data-testid="waiting-loop-video"
              src={WAITING_ROOM_LOOP_VIDEO_SRC}
              muted
              loop
              playsInline
              autoPlay
              preload="auto"
              onError={() => setWaitingLoopError(true)}
              className={`absolute inset-0 w-full h-full object-fill ${
                prefersReducedMotion ? '' : 'transition-opacity duration-200'
              } ${isCallClipVisible ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
            />
          ) : (
            /* Fallback UI ONLY when waiting-loop.mp4 itself cannot load (no baked-in artwork present) */
            <div
              data-testid="waiting-loop-fallback"
              className="absolute inset-0 w-full h-full bg-gradient-to-br from-[#0a4350] via-[#073139] to-[#05232a] flex flex-col items-center justify-center px-6 text-center gap-4"
            >
              <div className="space-y-1">
                <p className="text-lg sm:text-2xl font-bold text-amber-100">
                  ห้องพักรอตรวจ
                </p>
                <p className="text-xs sm:text-sm text-teal-100/80">
                  กดปุ่ม &ldquo;เรียกคนไข้ตามคิว&rdquo; เพื่อเริ่มตรวจผู้ป่วยรายถัดไป
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  id="waiting-room-back-fallback-btn"
                  type="button"
                  onClick={handleBackClick}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-full bg-[#0a3c48] hover:bg-[#0f4f5e] text-white font-semibold text-sm border border-teal-300/40 cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFF3A1]"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>กลับหน้าเริ่มต้น</span>
                </button>
                {!hasAssignedCase && (
                  <button
                    id="call-next-patient-fallback-btn"
                    type="button"
                    onClick={onCallNextPatient}
                    disabled={isRequestingCase}
                    className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-gradient-to-b from-[#FFF066] via-[#FFCA14] to-[#FFA600] text-[#1C1400] font-bold text-sm border border-[#FFF6B3] cursor-pointer disabled:opacity-70 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFF3A1]"
                  >
                    {isRequestingCase ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>พยาบาลกำลังเรียกคิว…</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                        <span>เรียกคนไข้ตามคิว</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Layer 2: Selected Audible Nurse-Call Clip (fades in only when ready; holds final frame on ended) */}
          {isShowingCallClip && callVideoSrc && (
            <video
              key={sessionToken}
              ref={callVideoRef}
              data-testid="call-patient-video"
              data-portrait-key={assignedPatient?.portraitKey}
              data-call-ready={callVideoReady ? 'true' : 'false'}
              src={callVideoSrc}
              playsInline
              preload="auto"
              onLoadedData={handleCallVideoLoadedData}
              onPlaying={handleCallVideoPlaying}
              onEnded={handleCallVideoEnded}
              onError={handleCallVideoError}
              className={`absolute inset-0 w-full h-full object-fill ${
                prefersReducedMotion ? '' : 'transition-opacity duration-200'
              } ${callVideoReady ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            />
          )}

          {/* Layer 3: Transparent Native <button> Hit Areas Aligned 1:1 to Baked-In Video Buttons */}
          {!waitingLoopError && phase !== 'PLAYBACK_BLOCKED' && phase !== 'CALL_ERROR' && (
            <div
              data-testid="waiting-room-hit-layer"
              className="absolute inset-0 z-10 pointer-events-none"
            >
              {/* Bottom-Left Transparent Hit Area: "กลับหน้าเริ่มต้น" */}
              {activeClipLayout.backButtonBounds && (
                <button
                  id="waiting-room-back-btn"
                  type="button"
                  onClick={handleBackClick}
                  aria-label="กลับหน้าเริ่มต้น"
                  style={toRectStyle(activeClipLayout.backButtonBounds)}
                  className="pointer-events-auto absolute rounded-full bg-transparent border-0 shadow-none p-0 cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFF3A1] focus-visible:ring-offset-2 focus-visible:ring-offset-[#052A32] before:content-[''] before:absolute before:-inset-y-2 before:-inset-x-1 sm:before:inset-0"
                >
                  <span className="sr-only">กลับหน้าเริ่มต้น</span>
                </button>
              )}

              {/* Bottom-Right Transparent Hit Area: "เรียกคนไข้ตามคิว" (active ONLY on waiting loop) */}
              {activeClipLayout.callButtonBounds && isCallActionable && (
                <button
                  id="call-next-patient-btn"
                  type="button"
                  onClick={onCallNextPatient}
                  disabled={!isCallActionable}
                  aria-label="เรียกคนไข้ตามคิว"
                  style={toRectStyle(activeClipLayout.callButtonBounds)}
                  className="pointer-events-auto absolute rounded-full bg-transparent border-0 shadow-none p-0 cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFF3A1] focus-visible:ring-offset-2 focus-visible:ring-offset-[#052A32] before:content-[''] before:absolute before:-inset-y-2 before:-inset-x-1 sm:before:inset-0"
                >
                  <span className="sr-only">เรียกคนไข้ตามคิว</span>
                </button>
              )}

              {/* Opaque non-tappable status cover strictly when baked-in call artwork is visible while pending/playing */}
              {activeClipLayout.callButtonBounds && shouldCoverBakedCallArtwork && (
                <div
                  data-testid="call-button-busy-cover"
                  role="status"
                  aria-live="polite"
                  style={toRectStyle(activeClipLayout.callButtonBounds)}
                  className="pointer-events-auto absolute rounded-full bg-[#0a3c48] border border-teal-300/40 text-teal-50 flex items-center justify-center gap-1.5 px-2 text-[10px] sm:text-xs md:text-sm font-semibold whitespace-nowrap overflow-hidden cursor-default"
                >
                  <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin shrink-0 text-amber-300" aria-hidden="true" />
                  <span className="truncate">พยาบาลกำลังเรียกคิว…</span>
                </div>
              )}
            </div>
          )}

          {/* Recovery Overlay 1: Browser blocked audible autoplay after API response */}
          {phase === 'PLAYBACK_BLOCKED' && assignedPatient && (
            <div
              data-testid="call-playback-blocked-overlay"
              className="absolute inset-0 z-20 bg-[#041d24]/75 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-6 text-center space-y-3 sm:space-y-4"
            >
              <p className="text-xs sm:text-base font-medium text-teal-50 max-w-md">
                เบราว์เซอร์หยุดการเล่นเสียงอัตโนมัติ กดปุ่มด้านล่างเพื่อฟังเสียงเรียกคิวจากพยาบาล
              </p>
              <button
                id="play-call-clip-btn"
                type="button"
                onClick={handleManualPlayCallClip}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] sm:min-h-[52px] px-6 sm:px-7 py-2.5 sm:py-3 rounded-full bg-gradient-to-b from-[#FFF066] via-[#FFCA14] to-[#FFA600] text-[#1C1400] font-bold text-sm sm:text-lg border-2 border-[#FFF6B3] shadow-[-3px_5px_0_#DF4E08,0_12px_24px_rgba(0,0,0,0.4)] hover:brightness-105 active:translate-y-[3px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFF3A1] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current shrink-0" aria-hidden="true" />
                <span>เล่นคลิปเรียกคิว</span>
              </button>
            </div>
          )}

          {/* Recovery Overlay 2: Call clip failed to load/decode — keep exact same patient & session */}
          {phase === 'CALL_ERROR' && assignedPatient && sessionToken && (
            <div
              data-testid="call-media-error-fallback"
              className="absolute inset-0 z-20 bg-[#041d24]/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-6 text-center space-y-3 sm:space-y-4"
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-amber-400/15 border border-amber-300/40 flex items-center justify-center text-amber-300">
                <AlertCircle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-md">
                <p className="text-[11px] sm:text-xs font-medium text-teal-200/90">
                  ไม่สามารถโหลดคลิปเสียงเรียกคิวได้
                </p>
                <h2 className="text-lg sm:text-2xl font-bold text-white">
                  {assignedPatient.displayName}
                </h2>
                <p className="text-xs sm:text-sm text-teal-100/80">
                  ผู้ป่วยรายนี้พร้อมเข้าห้องตรวจแล้ว สามารถเข้าสัมภาษณ์ได้ทันที
                </p>
              </div>
              <button
                id="waiting-room-fallback-enter-btn"
                type="button"
                onClick={() => completeToInterviewOnce(sessionToken)}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] sm:min-h-[50px] px-6 sm:px-7 py-2.5 sm:py-3 rounded-full bg-gradient-to-b from-[#FFF066] via-[#FFCA14] to-[#FFA600] text-[#1C1400] font-bold text-sm sm:text-base border-2 border-[#FFF6B3] shadow-[-3px_5px_0_#DF4E08,0_12px_24px_rgba(0,0,0,0.4)] hover:brightness-105 active:translate-y-[3px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFF3A1] cursor-pointer whitespace-nowrap"
              >
                <span>เข้าห้องตรวจ</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

