import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Header } from './components/Header.js';
import { PatientProfileAside } from './components/PatientProfileAside.js';
import { WaitingRoomView } from './components/WaitingRoomView.js';
import { PatientBriefingView } from './components/PatientBriefingView.js';
import { ChatPanel } from './components/ChatPanel.js';
import { LandingView } from './components/LandingView.js';
import { SubmissionModal } from './components/SubmissionModal.js';
import { EvaluationDashboard } from './components/EvaluationDashboard.js';
import { EducationalDisclaimer } from './components/EducationalDisclaimer.js';
import { ConversationMessage, EvaluationResult, LearnerSubmission, PublicPatientData, SimulationState } from './types.js';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis.js';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion.js';
import { useBackgroundMusic } from './context/BackgroundMusicContext.js';
import { splitReplyIntoChunks } from './utils/replyChunks.js';
import {
  ApiRequestError,
  isValidEvaluationResult,
  parseJsonApiResponse,
} from './utils/evaluationValidation.js';
import {
  INTERVIEW_ASSETS,
  getInterviewPatientPortraitAsset,
} from './data/interviewAssets.js';
import { AlertCircle } from 'lucide-react';

const MAX_LEARNER_TURNS = 30;
const REPLY_REVEAL_INTERVAL_MS = 85;
const SCREEN_FADE_OUT_MS = 100;
const PORTRAIT_DECODE_CAP_MS = 110;

type ScreenTransitionPhase = 'visible' | 'exiting' | 'entering';

// Helper function for safe JSON API requests that distinguishes HTTP/API, non-JSON/HTML, and JSON parse errors
async function postJson(url: string, body: unknown): Promise<any> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiRequestError(
      'network',
      'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่อีกครั้ง'
    );
  }

  return parseJsonApiResponse(res);
}

// Wait briefly for an image to decode (capped so slow/offline networks never stall navigation)
function waitForImageReady(src: string | undefined, maxWaitMs: number): Promise<void> {
  if (!src || typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };

    const timer = window.setTimeout(finish, maxWaitMs);
    const img = new Image();
    img.decoding = 'async';
    img.onload = finish;
    img.onerror = finish;
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      finish();
    } else if (typeof img.decode === 'function') {
      img.decode().then(finish).catch(finish);
    }
  });
}

export default function App() {
  const [simulationState, setSimulationState] = useState<SimulationState>('READY');
  const [screenPhase, setScreenPhase] = useState<ScreenTransitionPhase>('visible');
  const [caseSessionToken, setCaseSessionToken] = useState<string | null>(null);
  const [patient, setPatient] = useState<PublicPatientData | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState<boolean>(false);

  const [revealingMessageId, setRevealingMessageId] = useState<string | null>(null);
  const [revealedContent, setRevealedContent] = useState<string>('');

  const [learnerSubmission, setLearnerSubmission] = useState<LearnerSubmission | null>(null);
  const [evaluationResult, setEvaluationResult] = useState<EvaluationResult | null>(null);
  const [appError, setAppError] = useState<string | null>(null);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);

  const startingRef = useRef<boolean>(false);
  const startRequestIdRef = useRef<number>(0);
  const sendingRef = useRef<boolean>(false);
  const evaluatingRef = useRef<boolean>(false);
  const activeSessionTokenRef = useRef<string | null>(null);
  const patientRef = useRef<PublicPatientData | null>(null);
  patientRef.current = patient;
  const revealTimerRef = useRef<number | null>(null);

  const transitionIdRef = useRef<number>(0);
  const transitionTimerRef = useRef<number | null>(null);
  const transitionRaf1Ref = useRef<number | null>(null);
  const transitionRaf2Ref = useRef<number | null>(null);

  const prefersReducedMotion = usePrefersReducedMotion();
  const prefersReducedMotionRef = useRef<boolean>(prefersReducedMotion);
  prefersReducedMotionRef.current = prefersReducedMotion;

  const { setDucked } = useBackgroundMusic();

  const {
    isEnabled: isPatientTtsEnabled,
    isSupported: isSpeechSynthesisSupported,
    isSpeaking,
    speakingMessageId,
    isMuted,
    speak,
    stop: stopSpeech,
    toggleMute,
  } = useSpeechSynthesis();

  const cancelPendingTransition = useCallback(() => {
    transitionIdRef.current += 1;
    if (typeof window !== 'undefined') {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
      if (transitionRaf1Ref.current !== null) {
        window.cancelAnimationFrame(transitionRaf1Ref.current);
        transitionRaf1Ref.current = null;
      }
      if (transitionRaf2Ref.current !== null) {
        window.cancelAnimationFrame(transitionRaf2Ref.current);
        transitionRaf2Ref.current = null;
      }
    }
  }, []);

  // Smooth ~220ms dark-teal cross-fade between full screens; immediate under prefers-reduced-motion; safely cancellable
  const runScreenTransition = useCallback(
    (commitFn: () => void) => {
      cancelPendingTransition();
      const txId = transitionIdRef.current;

      if (prefersReducedMotionRef.current || typeof window === 'undefined') {
        commitFn();
        setScreenPhase('visible');
        return;
      }

      setScreenPhase('exiting');
      transitionTimerRef.current = window.setTimeout(() => {
        transitionTimerRef.current = null;
        if (transitionIdRef.current !== txId) return;

        commitFn();
        setScreenPhase('entering');

        transitionRaf1Ref.current = window.requestAnimationFrame(() => {
          transitionRaf1Ref.current = null;
          if (transitionIdRef.current !== txId) return;

          transitionRaf2Ref.current = window.requestAnimationFrame(() => {
            transitionRaf2Ref.current = null;
            if (transitionIdRef.current !== txId) return;
            setScreenPhase('visible');
          });
        });
      }, SCREEN_FADE_OUT_MS);
    },
    [cancelPendingTransition]
  );

  // Safety net: ensure music ducking is never left active outside the waiting room
  useEffect(() => {
    if (simulationState !== 'WAITING_ROOM') {
      setDucked(false);
    }
  }, [simulationState, setDucked]);

  // If reduced motion turns on mid-transition, settle visibly right away
  useEffect(() => {
    if (prefersReducedMotion) {
      setScreenPhase('visible');
    }
  }, [prefersReducedMotion]);

  const clearReplyReveal = useCallback(() => {
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    setRevealingMessageId(null);
    setRevealedContent('');
  }, []);

  const startReplyReveal = useCallback(
    (messageId: string, fullText: string) => {
      clearReplyReveal();

      if (prefersReducedMotion) {
        return;
      }

      const chunks = splitReplyIntoChunks(fullText);
      if (chunks.length <= 1) {
        return;
      }

      let index = 0;
      let accumulated = chunks[0];
      setRevealingMessageId(messageId);
      setRevealedContent(accumulated);

      const step = () => {
        index += 1;
        if (index >= chunks.length) {
          revealTimerRef.current = null;
          setRevealingMessageId(null);
          setRevealedContent('');
          return;
        }
        accumulated += chunks[index];
        setRevealedContent(accumulated);
        revealTimerRef.current = window.setTimeout(step, REPLY_REVEAL_INTERVAL_MS);
      };

      revealTimerRef.current = window.setTimeout(step, REPLY_REVEAL_INTERVAL_MS);
    },
    [clearReplyReveal, prefersReducedMotion]
  );

  // Immediately finish reply reveal if reduced-motion preference is turned on
  useEffect(() => {
    if (prefersReducedMotion) {
      clearReplyReveal();
    }
  }, [prefersReducedMotion, clearReplyReveal]);

  // Clear pending timers and animations on unmount
  useEffect(() => {
    return () => {
      cancelPendingTransition();
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
        revealTimerRef.current = null;
      }
    };
  }, [cancelPendingTransition]);

  // Timer effect runs ONLY during active interview (starts when entering exam room)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (simulationState === 'ACTIVE' && !isSubmissionModalOpen) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [simulationState, isSubmissionModalOpen]);

  // Step 1: Open the video-based waiting room without selecting a case yet (music keeps playing smoothly)
  const handleOpenWaitingRoom = () => {
    setDucked(false);
    stopSpeech();
    clearReplyReveal();
    startRequestIdRef.current += 1;
    activeSessionTokenRef.current = null;
    startingRef.current = false;
    sendingRef.current = false;
    evaluatingRef.current = false;
    setIsSubmissionModalOpen(false);

    runScreenTransition(() => {
      setIsStarting(false);
      setIsEvaluating(false);
      setCaseSessionToken(null);
      setPatient(null);
      setMessages([]);
      setElapsedSeconds(0);
      setLearnerSubmission(null);
      setEvaluationResult(null);
      setIsChatLoading(false);
      setAppError(null);
      setEvaluationError(null);
      setSimulationState('WAITING_ROOM');
    });
  };

  // Step 2: Called on "เรียกคนไข้ตามคิว" — guarded against duplicate clicks, calls /api/simulation/start once
  const handleCallNextPatient = async () => {
    if (startingRef.current || isStarting || activeSessionTokenRef.current) return;

    startingRef.current = true;
    const requestId = ++startRequestIdRef.current;

    stopSpeech();
    clearReplyReveal();
    setIsStarting(true);
    setAppError(null);

    try {
      const data = await postJson('/api/simulation/start', {});
      if (startRequestIdRef.current !== requestId) {
        return;
      }

      activeSessionTokenRef.current = data.caseSessionToken;
      setCaseSessionToken(data.caseSessionToken);
      setPatient(data.publicPatient);
      setMessages([]);
      setElapsedSeconds(0);
      setLearnerSubmission(null);
      setEvaluationResult(null);
    } catch (err: any) {
      if (startRequestIdRef.current !== requestId) {
        return;
      }
      console.error('Failed to start simulation:', err);
      activeSessionTokenRef.current = null;
      setCaseSessionToken(null);
      setPatient(null);
      // Stay in the waiting room and allow retry
      setAppError(err.message || 'เกิดข้อผิดพลาดในการเรียกคนไข้ตามคิว กรุณาลองใหม่อีกครั้ง');
    } finally {
      if (startRequestIdRef.current === requestId) {
        startingRef.current = false;
        setIsStarting(false);
      }
    }
  };

  // Step 3: Enter the interview cleanly once the nurse-call clip finishes (hold final video frame until portrait is decoded)
  const handleEnterInterviewFromWaitingRoom = useCallback(
    (completedSessionToken: string) => {
      if (!completedSessionToken || activeSessionTokenRef.current !== completedSessionToken) {
        return;
      }

      const currentPatient = patientRef.current;
      const portraitStillSrc = getInterviewPatientPortraitAsset(currentPatient?.portraitKey)?.staticSrc;

      const enterInterview = () => {
        if (activeSessionTokenRef.current !== completedSessionToken) {
          return;
        }
        runScreenTransition(() => {
          if (activeSessionTokenRef.current !== completedSessionToken) {
            return;
          }
          clearReplyReveal();
          setElapsedSeconds(0);
          setSimulationState((prev) => (prev === 'WAITING_ROOM' ? 'ACTIVE' : prev));
        });
      };

      if (prefersReducedMotionRef.current || !portraitStillSrc) {
        enterInterview();
        return;
      }

      void waitForImageReady(portraitStillSrc, PORTRAIT_DECODE_CAP_MS).then(enterInterview);
    },
    [clearReplyReveal, runScreenTransition]
  );

  // Preserved handler for PatientBriefingView if needed
  const handleEnterExamRoom = () => {
    if (!caseSessionToken || !patient) return;
    runScreenTransition(() => {
      clearReplyReveal();
      setElapsedSeconds(0);
      setSimulationState('ACTIVE');
    });
  };

  // Send message to AI Patient
  const handleSendMessage = async (question: string) => {
    const trimmedQuestion = question.trim();
    if (!caseSessionToken || !trimmedQuestion || isChatLoading || sendingRef.current) return;

    const currentTurnCount = messages.filter((m) => m.role === 'learner').length;
    if (currentTurnCount >= MAX_LEARNER_TURNS) return;

    sendingRef.current = true;
    stopSpeech();
    clearReplyReveal();

    const requestSessionToken = caseSessionToken;
    const now = new Date();
    const timeString = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const learnerMsg: ConversationMessage = {
      id: `learner-${Date.now()}`,
      role: 'learner',
      content: trimmedQuestion,
      timestamp: timeString,
    };

    const newMessages = [...messages, learnerMsg];
    setMessages(newMessages);
    setIsChatLoading(true);
    setAppError(null);

    try {
      const data = await postJson('/api/simulation/chat', {
        caseSessionToken: requestSessionToken,
        transcript: newMessages,
        question: trimmedQuestion,
      });

      // Ignore stale response if user restarted or began a new simulation while request was in flight
      if (activeSessionTokenRef.current !== requestSessionToken) {
        return;
      }

      const patientMsg: ConversationMessage = {
        id: `patient-${Date.now()}`,
        role: 'patient',
        content: data.response,
        timestamp: timeString,
      };

      // Store the full cleaned reply exactly once in the transcript
      setMessages((prev) => [...prev, patientMsg]);

      // Briefly reveal the complete reply in chunks (skipped immediately if prefers-reduced-motion)
      startReplyReveal(patientMsg.id, patientMsg.content);

      // Automatically read only patient responses when patient TTS is enabled
      if (isPatientTtsEnabled) {
        speak(patientMsg.content, patientMsg.id, { patientSex: patient?.sex });
      }
    } catch (err: any) {
      console.error('Error in chat:', err);
      if (activeSessionTokenRef.current === requestSessionToken) {
        // Revert transcript so the failed unanswered turn is not stuck in history
        setMessages(messages);
        setAppError(err.message || 'เกิดข้อผิดพลาดในการสื่อสารกับผู้ป่วยจำลอง กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      sendingRef.current = false;
      setIsChatLoading(false);
    }
  };

  // Replay an individual patient message on demand
  const handleReplayMessage = useCallback(
    (msg: ConversationMessage) => {
      if (!isPatientTtsEnabled || msg.role !== 'patient') return;
      speak(msg.content, msg.id, { force: true, patientSex: patient?.sex });
    },
    [isPatientTtsEnabled, speak, patient?.sex]
  );

  // Open submission modal cleanly and stop ongoing animations/speech
  const handleOpenSubmissionModal = () => {
    stopSpeech();
    clearReplyReveal();
    setEvaluationError(null);
    setIsSubmissionModalOpen(true);
  };

  // Submit diagnosis & clinical reasoning for evaluation (transition to results ONLY after valid EvaluationResult)
  const handleEvaluate = async (submission: LearnerSubmission) => {
    if (!caseSessionToken || evaluatingRef.current || isEvaluating) return;

    evaluatingRef.current = true;
    const requestSessionToken = caseSessionToken;

    const normalizedSubmission: LearnerSubmission = {
      diagnosis: submission.diagnosis.trim(),
      reasoning: submission.reasoning.trim(),
      nextStep: submission.nextStep.trim(),
    };

    // Always submit the complete stored transcript with exact learner/patient roles,
    // independent of any text-reveal animation state.
    const transcriptSnapshot: ConversationMessage[] = messages
      .filter((m) => (m.role === 'learner' || m.role === 'patient') && m.content.trim().length > 0)
      .map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content.trim(),
        timestamp: m.timestamp,
      }));

    stopSpeech();
    clearReplyReveal();
    setIsEvaluating(true);
    setAppError(null);
    setEvaluationError(null);

    try {
      const data = await postJson('/api/simulation/evaluate', {
        caseSessionToken: requestSessionToken,
        transcript: transcriptSnapshot,
        submission: normalizedSubmission,
      });

      if (activeSessionTokenRef.current !== requestSessionToken) {
        return;
      }

      const evaluation =
        data && typeof data === 'object' && !Array.isArray(data)
          ? (data as { evaluation?: unknown }).evaluation
          : undefined;

      if (!isValidEvaluationResult(evaluation)) {
        throw new ApiRequestError(
          'invalid_contract',
          'ข้อมูลผลการประเมินที่ได้รับจากเซิร์ฟเวอร์ไม่ครบถ้วนหรือไม่ตรงตามรูปแบบที่กำหนด กรุณาลองส่งประเมินใหม่อีกครั้ง'
        );
      }

      // Valid result confirmed: close modal smoothly and transition to the results dashboard
      setEvaluationError(null);
      setIsSubmissionModalOpen(false);
      runScreenTransition(() => {
        if (activeSessionTokenRef.current !== requestSessionToken) {
          return;
        }
        setEvaluationResult(evaluation);
        setLearnerSubmission(normalizedSubmission);
        setSimulationState('COMPLETED');
      });
    } catch (err: unknown) {
      if (activeSessionTokenRef.current === requestSessionToken) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'เกิดข้อผิดพลาดในการประเมินผล กรุณาลองใหม่อีกครั้ง';
        setEvaluationError(message);
      }
    } finally {
      evaluatingRef.current = false;
      setIsEvaluating(false);
    }
  };

  // Return to landing / start a new case (cancels pending transitions & preserves continuous music position)
  const handleRestart = () => {
    setDucked(false);
    stopSpeech();
    clearReplyReveal();
    startRequestIdRef.current += 1;
    activeSessionTokenRef.current = null;
    sendingRef.current = false;
    startingRef.current = false;
    evaluatingRef.current = false;
    setIsSubmissionModalOpen(false);

    runScreenTransition(() => {
      setIsStarting(false);
      setIsEvaluating(false);
      setSimulationState('READY');
      setCaseSessionToken(null);
      setPatient(null);
      setMessages([]);
      setElapsedSeconds(0);
      setLearnerSubmission(null);
      setEvaluationResult(null);
      setIsChatLoading(false);
      setAppError(null);
      setEvaluationError(null);
    });
  };

  const learnerTurns = messages.filter((m) => m.role === 'learner').length;
  const isPatientMotionActive = Boolean(revealingMessageId) && !isChatLoading && !prefersReducedMotion;

  const isActiveInterview = simulationState === 'ACTIVE';
  const isClinicTealStage = simulationState === 'ACTIVE' || simulationState === 'COMPLETED';
  const isStageHidden = screenPhase !== 'visible';

  return (
    <div
      data-simulation-state={simulationState}
      data-screen-phase={screenPhase}
      className={`relative flex flex-col h-dvh w-full antialiased overflow-hidden select-none ${
        simulationState === 'BRIEFING'
          ? 'bg-slate-50 text-slate-800'
          : 'bg-[#052A32] text-white'
      }`}
    >
      {/* Shared Full-Screen Teal Backdrop for ACTIVE Interview and COMPLETED Case Review Folder */}
      <div
        data-testid="interview-background-layer"
        aria-hidden="true"
        className={`absolute inset-0 z-0 pointer-events-none select-none bg-gradient-to-br from-[#0B5A5F] via-[#063F46] to-[#032329] ${
          prefersReducedMotion ? '' : 'transition-opacity duration-200'
        } ${isClinicTealStage ? 'opacity-100' : 'opacity-0'}`}
      >
        {isClinicTealStage && (
          <img
            src={INTERVIEW_ASSETS.background}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      {/* Transitioning Screen Stage (keeps app shell & audio provider stably mounted) */}
      <div
        data-testid="screen-transition-stage"
        className={`relative z-10 flex flex-1 flex-col min-h-0 overflow-hidden ${
          prefersReducedMotion ? '' : 'screen-transition-stage'
        } ${
          isStageHidden
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100 pointer-events-auto'
        }`}
      >
        {/* Header (hidden on landing menu and full-bleed waiting room; shown for interview & evaluation) */}
        {simulationState !== 'READY' && simulationState !== 'WAITING_ROOM' && (
          <Header
            state={simulationState}
            elapsedSeconds={elapsedSeconds}
            questionCount={learnerTurns}
            maxQuestions={MAX_LEARNER_TURNS}
            onSubmitClick={handleOpenSubmissionModal}
            onRestartClick={handleRestart}
          />
        )}

        {/* Global Error Banner if any */}
        {appError && (
          <div className="relative z-20 bg-rose-50 border-b border-rose-200 px-4 py-2 text-xs text-rose-700 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{appError}</span>
            </div>
            <button
              onClick={() => setAppError(null)}
              className="text-rose-500 hover:text-rose-800 font-bold px-2 py-0.5 text-xs"
            >
              ปิด
            </button>
          </div>
        )}

        {/* Main View Area */}
        <main
          className={`relative z-10 flex flex-1 flex-col lg:flex-row overflow-hidden min-h-0 ${
            isActiveInterview
              ? 'w-full max-w-[1440px] mx-auto px-2.5 py-2 sm:px-5 sm:py-3 lg:px-6 lg:py-4 gap-2 sm:gap-3 lg:gap-5'
              : ''
          }`}
        >
          {simulationState === 'READY' && (
            <LandingView
              onStart={handleOpenWaitingRoom}
              isLoading={false}
              prefersReducedMotion={prefersReducedMotion}
            />
          )}

          {simulationState === 'WAITING_ROOM' && (
            <WaitingRoomView
              assignedPatient={patient}
              sessionToken={caseSessionToken}
              isRequestingCase={isStarting}
              prefersReducedMotion={prefersReducedMotion}
              onCallNextPatient={handleCallNextPatient}
              onEnterInterview={handleEnterInterviewFromWaitingRoom}
              onBackToLanding={handleRestart}
            />
          )}

          {simulationState === 'BRIEFING' && patient && (
            <PatientBriefingView
              patient={patient}
              prefersReducedMotion={prefersReducedMotion}
              onEnterExamRoom={handleEnterExamRoom}
              onReset={handleRestart}
            />
          )}

          {simulationState === 'ACTIVE' && patient && (
            <>
              <PatientProfileAside
                patient={patient}
                isAwaitingReply={isChatLoading}
                isMotionActive={isPatientMotionActive}
                motionSessionKey={revealingMessageId}
                prefersReducedMotion={prefersReducedMotion}
              />
              <ChatPanel
                messages={messages}
                isLoading={isChatLoading}
                onSendMessage={handleSendMessage}
                questionCount={learnerTurns}
                maxQuestions={MAX_LEARNER_TURNS}
                onFinishCase={handleOpenSubmissionModal}
                isPatientTtsEnabled={isPatientTtsEnabled}
                isSpeechSynthesisSupported={isSpeechSynthesisSupported}
                isSpeaking={isSpeaking}
                speakingMessageId={speakingMessageId}
                isMuted={isMuted}
                onReplayMessage={handleReplayMessage}
                onStopSpeech={stopSpeech}
                onToggleMute={toggleMute}
                revealingMessageId={revealingMessageId}
                revealedContent={revealedContent}
                onSkipReveal={clearReplyReveal}
              />
            </>
          )}

          {simulationState === 'COMPLETED' && evaluationResult && (
            <EvaluationDashboard
              evaluation={evaluationResult}
              submission={learnerSubmission}
              patient={patient}
              onRestart={handleRestart}
            />
          )}
        </main>
      </div>

      {/* Submission Modal (outside fading stage so backdrop & clipboard animate independently) */}
      <SubmissionModal
        isOpen={isSubmissionModalOpen}
        onClose={() => {
          if (!isEvaluating) {
            setIsSubmissionModalOpen(false);
          }
        }}
        onSubmit={handleEvaluate}
        isEvaluating={isEvaluating}
        patient={patient}
        serverError={evaluationError}
        onClearServerError={() => setEvaluationError(null)}
        sessionKey={caseSessionToken}
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* Educational Disclaimer Footer */}
      <div className="relative z-10 shrink-0">
        <EducationalDisclaimer
          variant={
            simulationState === 'READY' ||
            simulationState === 'WAITING_ROOM' ||
            simulationState === 'ACTIVE' ||
            simulationState === 'COMPLETED'
              ? 'landing'
              : 'light'
          }
        />
      </div>
    </div>
  );
}

