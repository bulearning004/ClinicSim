import { useState, useRef, useEffect, useCallback } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEventLike) => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export interface UseSpeechRecognitionOptions {
  lang?: string;
  maxLength?: number;
  onTranscriptChange?: (combinedText: string, meta: { finalText: string; interimText: string }) => void;
  onStart?: () => void;
}

export interface UseSpeechRecognitionReturn {
  isSupported: boolean;
  isListening: boolean;
  interimTranscript: string;
  finalTranscript: string;
  error: string | null;
  startListening: (baseText?: string) => void;
  stopListening: () => void;
  abortListening: () => void;
  resetTranscript: () => void;
  clearError: () => void;
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as WindowWithSpeechRecognition;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function mapRecognitionErrorToThai(errorCode: string): string | null {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'ไม่ได้รับอนุญาตให้ใช้งานไมโครโฟน กรุณาเปิดสิทธิ์ไมโครโฟนในการตั้งค่าเบราว์เซอร์ หรือพิมพ์คำถามแทน';
    case 'audio-capture':
      return 'ไม่พบไมโครโฟนหรืออุปกรณ์เสียงไม่พร้อมใช้งาน กรุณาตรวจสอบไมโครโฟนของคุณ';
    case 'no-speech':
      return 'ไม่ได้ยินเสียงพูด กรุณากดปุ่มไมโครโฟนแล้วลองพูดใหม่อีกครั้ง';
    case 'network':
      return 'เกิดข้อผิดพลาดเครือข่ายระหว่างรับรู้เสียง กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต';
    case 'language-not-supported':
      return 'เบราว์เซอร์ไม่รองรับการรับรู้เสียงภาษาไทย (th-TH) กรุณาใช้การพิมพ์แทน';
    case 'aborted':
      return null;
    default:
      return 'ไม่สามารถรับรู้เสียงได้ในขณะนี้ กรุณาลองใหม่อีกครั้งหรือพิมพ์คำถามแทน';
  }
}

function joinTranscriptParts(base: string, spoken: string, maxLength: number): string {
  const trimmedBase = base.trim();
  const trimmedSpoken = spoken.trim();

  let combined = '';
  if (trimmedBase && trimmedSpoken) {
    combined = `${trimmedBase} ${trimmedSpoken}`;
  } else {
    combined = trimmedBase || trimmedSpoken;
  }

  return combined.slice(0, maxLength);
}

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
): UseSpeechRecognitionReturn {
  const { lang = 'th-TH', maxLength = 500, onTranscriptChange, onStart } = options;

  const [isSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [isListening, setIsListening] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [finalTranscript, setFinalTranscript] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef<string>('');
  const accumulatedFinalRef = useRef<string>('');
  const isManualStopRef = useRef<boolean>(false);
  const onTranscriptChangeRef = useRef(onTranscriptChange);
  const onStartRef = useRef(onStart);

  useEffect(() => {
    onTranscriptChangeRef.current = onTranscriptChange;
  }, [onTranscriptChange]);

  useEffect(() => {
    onStartRef.current = onStart;
  }, [onStart]);

  const stopListening = useCallback(() => {
    isManualStopRef.current = true;
    const instance = recognitionRef.current;
    if (instance) {
      try {
        instance.stop();
      } catch {
        // Ignore if recognition already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const abortListening = useCallback(() => {
    isManualStopRef.current = true;
    const instance = recognitionRef.current;
    if (instance) {
      try {
        instance.onresult = null;
        instance.onerror = null;
        instance.onend = null;
        instance.onstart = null;
        instance.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const resetTranscript = useCallback(() => {
    baseTextRef.current = '';
    accumulatedFinalRef.current = '';
    setFinalTranscript('');
    setInterimTranscript('');
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const startListening = useCallback(
    (baseText = '') => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setError('เบราว์เซอร์นี้ไม่รองรับการสั่งงานด้วยเสียง กรุณาพิมพ์คำถามตามปกติ');
        return;
      }

      // Abort any stale active session cleanly before starting fresh
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onresult = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onend = null;
          recognitionRef.current.onstart = null;
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }

      setError(null);
      baseTextRef.current = baseText;
      accumulatedFinalRef.current = '';
      isManualStopRef.current = false;
      setFinalTranscript('');
      setInterimTranscript('');

      const recognition = new Ctor();
      recognition.lang = lang;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        onStartRef.current?.();
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let sessionFinal = '';
        let sessionInterim = '';

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            sessionFinal += text;
          } else {
            sessionInterim += text;
          }
        }

        accumulatedFinalRef.current = sessionFinal.trim();
        const trimmedInterim = sessionInterim.trim();

        setFinalTranscript(accumulatedFinalRef.current);
        setInterimTranscript(trimmedInterim);

        const spokenCombined = [accumulatedFinalRef.current, trimmedInterim]
          .filter(Boolean)
          .join(' ');
        const fullText = joinTranscriptParts(baseTextRef.current, spokenCombined, maxLength);

        onTranscriptChangeRef.current?.(fullText, {
          finalText: accumulatedFinalRef.current,
          interimText: trimmedInterim,
        });
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'aborted' && isManualStopRef.current) {
          return;
        }
        const message = mapRecognitionErrorToThai(event.error);
        if (message) {
          setError(message);
        }
        setIsListening(false);
        setInterimTranscript('');
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        // Ensure final committed text remains cleanly in the input without dangling interim text
        if (accumulatedFinalRef.current && !isManualStopRef.current) {
          const fullText = joinTranscriptParts(
            baseTextRef.current,
            accumulatedFinalRef.current,
            maxLength
          );
          onTranscriptChangeRef.current?.(fullText, {
            finalText: accumulatedFinalRef.current,
            interimText: '',
          });
        }
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
      };

      recognitionRef.current = recognition;

      try {
        recognition.start();
      } catch (err) {
        console.error('SpeechRecognition start failed:', err);
        setError('ไม่สามารถเริ่มรับเสียงจากไมโครโฟนได้ กรุณาลองใหม่อีกครั้ง');
        setIsListening(false);
        recognitionRef.current = null;
      }
    },
    [lang, maxLength]
  );

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onresult = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onend = null;
          recognitionRef.current.onstart = null;
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    finalTranscript,
    error,
    startListening,
    stopListening,
    abortListening,
    resetTranscript,
    clearError,
  };
}
