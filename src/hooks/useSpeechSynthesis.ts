import { useState, useEffect, useRef, useCallback } from 'react';

// Single setting to toggle patient text-to-speech playback (temporarily disabled by default).
export const PATIENT_TTS_ENABLED = false;

export interface SpeakOptions {
  force?: boolean;
  patientSex?: string;
}

export interface UseSpeechSynthesisReturn {
  isEnabled: boolean;
  isSupported: boolean;
  isSpeaking: boolean;
  speakingMessageId: string | null;
  isMuted: boolean;
  hasThaiVoice: boolean;
  speak: (text: string, messageId?: string, options?: SpeakOptions) => void;
  stop: () => void;
  toggleMute: () => void;
}

function checkSpeechSynthesisSupport(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function selectPreferredThaiVoice(
  voices: SpeechSynthesisVoice[],
  patientSex?: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const thaiVoices = voices.filter((voice) => {
    const lang = (voice.lang || '').toLowerCase();
    return lang === 'th-th' || lang.startsWith('th-') || lang === 'th';
  });

  if (!thaiVoices.length) return null;

  // Prefer gender-matched Thai voice if available on the user's OS/browser
  if (patientSex) {
    const isMale = patientSex.includes('ชาย') || patientSex.toLowerCase() === 'male';
    const isFemale = patientSex.includes('หญิง') || patientSex.toLowerCase() === 'female';

    if (isMale) {
      const maleVoice = thaiVoices.find((v) =>
        /niwat|pattara|male|ชาย/i.test(v.name)
      );
      if (maleVoice) return maleVoice;
    }

    if (isFemale) {
      const femaleVoice = thaiVoices.find((v) =>
        /premwadee|achara|kanya|female|หญิง/i.test(v.name)
      );
      if (femaleVoice) return femaleVoice;
    }
  }

  // Prefer explicit th-TH natural/Google/Microsoft voices, then default Thai voice
  const exactThai =
    thaiVoices.find((v) => v.lang.toLowerCase() === 'th-th' && v.default) ||
    thaiVoices.find((v) => v.lang.toLowerCase() === 'th-th') ||
    thaiVoices[0];

  return exactThai || null;
}

export function useSpeechSynthesis(
  enabled: boolean = PATIENT_TTS_ENABLED
): UseSpeechSynthesisReturn {
  const [isSupported] = useState<boolean>(() => checkSpeechSynthesisSupport());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const isEnabledRef = useRef<boolean>(enabled);
  const isMutedRef = useRef<boolean>(false);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakSessionRef = useRef<number>(0);

  useEffect(() => {
    isEnabledRef.current = enabled;
    if (!enabled) {
      // Cancel any queued or ongoing playback immediately when patient TTS is disabled
      speakSessionRef.current += 1;
      activeUtteranceRef.current = null;
      if (isSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore cancel errors
        }
      }
      setIsSpeaking(false);
      setSpeakingMessageId(null);
    }
  }, [enabled, isSupported]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      try {
        const available = window.speechSynthesis.getVoices();
        if (available && available.length > 0) {
          setVoices(available);
        }
      } catch {
        // Ignore browser voice enumeration errors
      }
    };

    loadVoices();

    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      };
    } else {
      window.speechSynthesis.onvoiceschanged = loadVoices;
      return () => {
        window.speechSynthesis.onvoiceschanged = null;
      };
    }
  }, [isSupported]);

  const stop = useCallback(() => {
    speakSessionRef.current += 1;
    activeUtteranceRef.current = null;
    if (isSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  }, [isSupported]);

  const speak = useCallback(
    (text: string, messageId?: string, options: SpeakOptions = {}) => {
      if (!isEnabledRef.current || !isSupported) {
        if (isSupported) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // Ignore cancel errors
          }
        }
        return;
      }
      const cleanText = text.trim();
      if (!cleanText) return;

      const { force = false, patientSex } = options;

      // Respect mute setting for automatic playback; explicit replay with force can unmute or play
      if (isMutedRef.current && !force) {
        return;
      }

      if (isMutedRef.current && force) {
        isMutedRef.current = false;
        setIsMuted(false);
      }

      // Cancel any ongoing speech cleanly before queuing the new utterance
      speakSessionRef.current += 1;
      const currentSession = speakSessionRef.current;

      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'th-TH';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      const latestVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const preferredVoice = selectPreferredThaiVoice(latestVoices, patientSex);
      if (preferredVoice) {
        utterance.voice = preferredVoice;
        utterance.lang = preferredVoice.lang || 'th-TH';
      }

      utterance.onstart = () => {
        if (speakSessionRef.current !== currentSession) return;
        setIsSpeaking(true);
        setSpeakingMessageId(messageId ?? null);
      };

      utterance.onend = () => {
        if (speakSessionRef.current !== currentSession) return;
        activeUtteranceRef.current = null;
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };

      utterance.onerror = () => {
        if (speakSessionRef.current !== currentSession) return;
        activeUtteranceRef.current = null;
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };

      // Hold reference to prevent Chromium garbage-collection bug dropping onend
      activeUtteranceRef.current = utterance;

      try {
        setIsSpeaking(true);
        setSpeakingMessageId(messageId ?? null);
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error('SpeechSynthesis speak failed:', err);
        activeUtteranceRef.current = null;
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      }
    },
    [isSupported, voices]
  );

  const toggleMute = useCallback(() => {
    if (!isEnabledRef.current) {
      if (isSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore cancel errors
        }
      }
      return;
    }
    setIsMuted((prev) => {
      const nextMuted = !prev;
      isMutedRef.current = nextMuted;
      if (nextMuted) {
        speakSessionRef.current += 1;
        activeUtteranceRef.current = null;
        if (isSupported) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // Ignore cancel errors
          }
        }
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      }
      return nextMuted;
    });
  }, [isSupported]);

  // Always cancel speech when unmounting
  useEffect(() => {
    return () => {
      if (isSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore unmount cancel errors
        }
      }
    };
  }, [isSupported]);

  const hasThaiVoice = voices.some((v) => (v.lang || '').toLowerCase().startsWith('th'));

  return {
    isEnabled: enabled,
    isSupported,
    isSpeaking,
    speakingMessageId,
    isMuted,
    hasThaiVoice,
    speak,
    stop,
    toggleMute,
  };
}
