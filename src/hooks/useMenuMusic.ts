import { useCallback, useEffect, useRef, useState } from 'react';

export const MENU_MUSIC_SRC = '/audio/menu-loop.mp3';
export const MENU_MUSIC_TARGET_VOLUME = 0.25;
export const MENU_MUSIC_DUCKED_VOLUME = 0.05;
export const MENU_MUSIC_DUCK_DOWN_MS = 180;
export const MENU_MUSIC_DUCK_UP_MS = 260;
export const MENU_MUSIC_ERROR_MESSAGE = 'เปิดเพลงไม่ได้ กรุณาลองอีกครั้ง';

export interface BackgroundMusicController {
  /** True when user has enabled music and playback is active (including while ducked for nurse call). */
  isPlaying: boolean;
  /** True while ducked for audible nurse-call dialogue. */
  isDucked: boolean;
  /** Actionable Thai retry message when browser playback fails. */
  errorMessage: string | null;
  /** Toggle background music on/off from an explicit user click. */
  toggleMusic: () => Promise<void>;
  /** Duck or restore music volume during audible nurse-call dialogue. */
  setDucked: (ducked: boolean) => void;
  /** Clear transient error text if desired. */
  clearError: () => void;
}

/**
 * Pure helper to determine whether browser allows programmatic HTMLAudioElement.volume adjustment.
 * Mobile Safari / iOS locks audio.volume to 1 (read-only), so we fall back to pause/resume during calls.
 */
export function applyVolumeOrDetectReadOnly(
  audio: HTMLAudioElement,
  desiredVolume: number
): boolean {
  const clamped = Math.max(0, Math.min(1, Number(desiredVolume.toFixed(4))));
  try {
    audio.volume = clamped;
  } catch {
    return false;
  }
  return Math.abs(audio.volume - clamped) <= 0.03;
}

/**
 * App-level continuous background music controller using one persistent looping HTMLAudioElement.
 * - Starts ONLY after explicit user action; reflects actual playback state.
 * - Preserves playback position across all screens, modals, and new cases.
 * - Smoothly ducks volume (0.25 -> 0.05) during audible nurse-call dialogue and restores on end/error/exit.
 * - Falls back to pause & resume-from-saved-position when browser volume is read-only.
 * - Turning music off during a nurse call guarantees no automatic resumption afterward.
 * - Pauses when tab is hidden and resumes from saved position when visible (if still enabled and not call-paused).
 */
export function useBackgroundMusicController(): BackgroundMusicController {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDucked, setIsDucked] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rampTimerRef = useRef<number | null>(null);
  const isEnabledRef = useRef(false);
  const isDuckedRef = useRef(false);
  const isStartingPlayRef = useRef(false);
  const pausedForDuckRef = useRef(false);
  const resumeOnVisibleRef = useRef(false);
  const savedTimeRef = useRef<number>(0);

  const cancelRamp = useCallback(() => {
    if (rampTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearInterval(rampTimerRef.current);
      rampTimerRef.current = null;
    }
  }, []);

  const ensureAudioElement = useCallback((): HTMLAudioElement => {
    let audio = audioRef.current;
    if (!audio) {
      audio = new Audio(MENU_MUSIC_SRC);
      audio.loop = true;
      audio.preload = 'none';
      audio.volume = MENU_MUSIC_TARGET_VOLUME;
      audioRef.current = audio;
    } else {
      if (audio.error) {
        audio.src = MENU_MUSIC_SRC;
        audio.load();
      }
      audio.loop = true;
      audio.preload = 'none';
    }
    return audio;
  }, []);

  const pauseForDuckFallback = useCallback(
    (audio: HTMLAudioElement) => {
      cancelRamp();
      if (Number.isFinite(audio.currentTime) && audio.currentTime >= 0) {
        savedTimeRef.current = audio.currentTime;
      }
      pausedForDuckRef.current = true;
      audio.pause();
    },
    [cancelRamp]
  );

  const rampVolumeTo = useCallback(
    (
      audio: HTMLAudioElement,
      targetVolume: number,
      durationMs: number,
      onReadOnlyVolume?: () => void
    ) => {
      cancelRamp();

      if (typeof window === 'undefined' || durationMs <= 0) {
        const applied = applyVolumeOrDetectReadOnly(audio, targetVolume);
        if (!applied && onReadOnlyVolume) {
          onReadOnlyVolume();
        }
        return;
      }

      const startVolume = Math.max(0, Math.min(1, audio.volume));
      const delta = targetVolume - startVolume;

      if (Math.abs(delta) < 0.005) {
        const applied = applyVolumeOrDetectReadOnly(audio, targetVolume);
        if (!applied && onReadOnlyVolume) {
          onReadOnlyVolume();
        }
        return;
      }

      const stepMs = 20;
      const totalSteps = Math.max(1, Math.round(durationMs / stepMs));
      let step = 0;

      // Immediately probe first step to detect read-only volume browsers without delay
      step = 1;
      const firstValue = startVolume + delta * (step / totalSteps);
      const volumeWritable = applyVolumeOrDetectReadOnly(audio, firstValue);
      if (!volumeWritable) {
        if (onReadOnlyVolume) {
          onReadOnlyVolume();
        }
        return;
      }

      if (step >= totalSteps) {
        applyVolumeOrDetectReadOnly(audio, targetVolume);
        return;
      }

      rampTimerRef.current = window.setInterval(() => {
        step += 1;
        const progress = Math.min(1, step / totalSteps);
        const nextVol = startVolume + delta * progress;
        applyVolumeOrDetectReadOnly(audio, nextVol);

        if (step >= totalSteps) {
          cancelRamp();
          applyVolumeOrDetectReadOnly(audio, targetVolume);
        }
      }, stepMs);
    },
    [cancelRamp]
  );

  const setDucked = useCallback(
    (ducked: boolean) => {
      if (isDuckedRef.current === ducked) {
        return;
      }
      isDuckedRef.current = ducked;
      setIsDucked(ducked);

      const audio = audioRef.current;
      if (!audio || !isEnabledRef.current) {
        // Never resume or touch playback if the learner has music turned OFF.
        pausedForDuckRef.current = false;
        return;
      }

      if (ducked) {
        if (audio.paused) {
          // Already paused (e.g., tab hidden); remember to apply ducked volume/state when visible.
          return;
        }
        rampVolumeTo(audio, MENU_MUSIC_DUCKED_VOLUME, MENU_MUSIC_DUCK_DOWN_MS, () => {
          // Browser cannot duck volume programmatically -> pause cleanly during nurse call
          pauseForDuckFallback(audio);
        });
      } else {
        // Restore only if music is STILL enabled by the user
        if (!isEnabledRef.current) {
          pausedForDuckRef.current = false;
          return;
        }

        if (pausedForDuckRef.current) {
          pausedForDuckRef.current = false;
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
            resumeOnVisibleRef.current = true;
            return;
          }
          try {
            if (
              Number.isFinite(savedTimeRef.current) &&
              savedTimeRef.current > 0 &&
              Math.abs(audio.currentTime - savedTimeRef.current) > 0.25
            ) {
              audio.currentTime = savedTimeRef.current;
            }
          } catch {
            // Ignore seek errors on browsers that restrict seeking before metadata
          }
          applyVolumeOrDetectReadOnly(audio, MENU_MUSIC_TARGET_VOLUME);
          audio.play().catch(() => {
            if (isEnabledRef.current) {
              isEnabledRef.current = false;
              setIsPlaying(false);
              setErrorMessage(MENU_MUSIC_ERROR_MESSAGE);
            }
          });
          return;
        }

        if (!audio.paused) {
          rampVolumeTo(audio, MENU_MUSIC_TARGET_VOLUME, MENU_MUSIC_DUCK_UP_MS);
        } else {
          applyVolumeOrDetectReadOnly(audio, MENU_MUSIC_TARGET_VOLUME);
        }
      }
    },
    [pauseForDuckFallback, rampVolumeTo]
  );

  const toggleMusic = useCallback(async () => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      setErrorMessage(MENU_MUSIC_ERROR_MESSAGE);
      return;
    }

    // Turn OFF: preserve current playback position, prevent any auto-resume after a call
    if (isEnabledRef.current) {
      cancelRamp();
      isStartingPlayRef.current = false;
      isEnabledRef.current = false;
      pausedForDuckRef.current = false;
      resumeOnVisibleRef.current = false;
      setIsPlaying(false);
      setErrorMessage(null);

      const audio = audioRef.current;
      if (audio) {
        if (Number.isFinite(audio.currentTime) && audio.currentTime >= 0) {
          savedTimeRef.current = audio.currentTime;
        }
        audio.pause();
        applyVolumeOrDetectReadOnly(audio, MENU_MUSIC_TARGET_VOLUME);
      }
      return;
    }

    if (isStartingPlayRef.current) {
      return;
    }

    cancelRamp();
    setErrorMessage(null);
    isStartingPlayRef.current = true;

    const audio = ensureAudioElement();
    const desiredVolume = isDuckedRef.current
      ? MENU_MUSIC_DUCKED_VOLUME
      : MENU_MUSIC_TARGET_VOLUME;
    const volumeWritable = applyVolumeOrDetectReadOnly(audio, desiredVolume);

    // If resuming from a saved position without resetting to 0
    try {
      if (
        Number.isFinite(savedTimeRef.current) &&
        savedTimeRef.current > 0 &&
        audio.currentTime === 0 &&
        audio.readyState >= 1
      ) {
        audio.currentTime = savedTimeRef.current;
      }
    } catch {
      // Ignore pre-metadata seek error
    }

    try {
      await audio.play();

      if (!audio.paused) {
        isEnabledRef.current = true;
        setIsPlaying(true);

        // If a nurse call is active right now and this browser cannot duck volume, pause until call ends
        if (isDuckedRef.current && !volumeWritable) {
          pauseForDuckFallback(audio);
        } else if (isDuckedRef.current) {
          applyVolumeOrDetectReadOnly(audio, MENU_MUSIC_DUCKED_VOLUME);
        } else {
          applyVolumeOrDetectReadOnly(audio, MENU_MUSIC_TARGET_VOLUME);
        }
      } else {
        isEnabledRef.current = false;
        setIsPlaying(false);
        setErrorMessage(MENU_MUSIC_ERROR_MESSAGE);
      }
    } catch {
      audio.pause();
      isEnabledRef.current = false;
      pausedForDuckRef.current = false;
      setIsPlaying(false);
      setErrorMessage(MENU_MUSIC_ERROR_MESSAGE);
    } finally {
      isStartingPlayRef.current = false;
    }
  }, [cancelRamp, ensureAudioElement, pauseForDuckFallback]);

  const clearError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  // Pause when browser tab becomes hidden; resume cleanly from saved position when visible again
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleVisibilityChange = () => {
      const audio = audioRef.current;
      if (!audio) return;

      if (document.visibilityState === 'hidden') {
        cancelRamp();
        if (isEnabledRef.current && !audio.paused) {
          if (Number.isFinite(audio.currentTime) && audio.currentTime >= 0) {
            savedTimeRef.current = audio.currentTime;
          }
          resumeOnVisibleRef.current = true;
          audio.pause();
        }
      } else if (
        document.visibilityState === 'visible' &&
        resumeOnVisibleRef.current &&
        isEnabledRef.current &&
        !pausedForDuckRef.current
      ) {
        resumeOnVisibleRef.current = false;
        const desiredVolume = isDuckedRef.current
          ? MENU_MUSIC_DUCKED_VOLUME
          : MENU_MUSIC_TARGET_VOLUME;
        const volumeWritable = applyVolumeOrDetectReadOnly(audio, desiredVolume);

        if (isDuckedRef.current && !volumeWritable) {
          pauseForDuckFallback(audio);
          return;
        }

        audio.play().catch(() => {
          isEnabledRef.current = false;
          setIsPlaying(false);
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [cancelRamp, pauseForDuckFallback]);

  // Full cleanup only when the app-level provider unmounts
  useEffect(() => {
    return () => {
      cancelRamp();
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.src = '';
        audioRef.current = null;
      }
    };
  }, [cancelRamp]);

  return {
    isPlaying,
    isDucked,
    errorMessage,
    toggleMusic,
    setDucked,
    clearError,
  };
}
