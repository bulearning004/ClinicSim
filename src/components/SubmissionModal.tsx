import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, RotateCw, User } from 'lucide-react';
import { LearnerSubmission, PublicPatientData } from '../types.js';
import { getInterviewPatientPortraitAsset } from '../data/interviewAssets.js';
import { getPatientPortraitAsset } from '../data/patientPortraits.js';
import { MusicToggleButton } from './MusicToggleButton.js';

const MODAL_EXIT_DURATION_MS = 170;

const SUBMISSION_ASSETS = {
  boardFrame: '/assets/submission/submission-board-frame.png',
  clipboardClip: '/assets/submission/gold-clipboard-clip.png',
  paperTexture: '/assets/submission/cream-paper-texture.png',
} as const;

interface SubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (submission: LearnerSubmission) => void;
  isEvaluating: boolean;
  patient?: PublicPatientData | null;
  serverError?: string | null;
  onClearServerError?: () => void;
  sessionKey?: string | null;
  prefersReducedMotion?: boolean;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'textarea:not([disabled])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');

  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

export const SubmissionModal: React.FC<SubmissionModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isEvaluating,
  patient = null,
  serverError = null,
  onClearServerError,
  sessionKey = null,
  prefersReducedMotion = false,
}) => {
  const [diagnosis, setDiagnosis] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [portraitSrcIndex, setPortraitSrcIndex] = useState(0);
  const [clipFailed, setClipFailed] = useState(false);
  const [renderState, setRenderState] = useState<'closed' | 'open' | 'exiting'>(
    isOpen ? 'open' : 'closed'
  );

  const previousSessionKeyRef = useRef<string | null>(sessionKey);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const diagnosisInputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isEvaluatingRef = useRef(isEvaluating);
  isEvaluatingRef.current = isEvaluating;

  const portraitCandidates = [
    getInterviewPatientPortraitAsset(patient?.portraitKey)?.staticSrc,
    getPatientPortraitAsset(patient?.portraitKey)?.staticSrc,
  ].filter((src): src is string => Boolean(src));

  const activePortraitSrc = portraitCandidates[portraitSrcIndex] ?? null;

  // Reset portrait fallback index whenever the active patient changes
  useEffect(() => {
    setPortraitSrcIndex(0);
  }, [patient?.portraitKey]);

  // Preserve learner draft across errors/retries and closing/reopening within the same case;
  // reset draft only when starting a new case or leaving the active case.
  useEffect(() => {
    if (previousSessionKeyRef.current !== sessionKey) {
      previousSessionKeyRef.current = sessionKey;
      setDiagnosis('');
      setReasoning('');
      setNextStep('');
      setValidationError(null);
    }
  }, [sessionKey]);

  // Smooth open/close modal animation with immediate reduced-motion fallback & clean timer cancellation
  useEffect(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }

    if (isOpen) {
      setRenderState('open');
      return;
    }

    if (prefersReducedMotion) {
      setRenderState('closed');
      return;
    }

    setRenderState((prev) => {
      if (prev === 'closed') return 'closed';
      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        setRenderState('closed');
      }, MODAL_EXIT_DURATION_MS);
      return 'exiting';
    });

    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [isOpen, prefersReducedMotion]);

  // Manage keyboard focus entry, restoration, Escape close, and Tab trap strictly while open
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = window.setTimeout(() => {
      if (diagnosisInputRef.current && !diagnosisInputRef.current.disabled) {
        diagnosisInputRef.current.focus();
      } else {
        dialogRef.current?.focus();
      }
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!isEvaluatingRef.current) {
          e.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current);
        if (focusables.length === 0) {
          e.preventDefault();
          dialogRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const current = document.activeElement;

        if (e.shiftKey) {
          if (current === first || !dialogRef.current.contains(current)) {
            e.preventDefault();
            last.focus();
          }
        } else if (current === last || !dialogRef.current.contains(current)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected) {
        prev.focus();
      }
    };
  }, [isOpen]);

  if (renderState === 'closed') return null;

  const isExiting = renderState === 'exiting';
  const activeError = validationError || serverError;

  const handleFieldChange = (
    setter: React.Dispatch<React.SetStateAction<string>>,
    value: string
  ) => {
    setter(value);
    if (validationError) setValidationError(null);
    if (serverError && onClearServerError) onClearServerError();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEvaluating || isExiting) return;

    if (!diagnosis.trim() || !reasoning.trim() || !nextStep.trim()) {
      setValidationError('กรุณากรอกข้อมูลให้ครบถ้วนทั้ง 3 ส่วน');
      return;
    }

    setValidationError(null);
    onSubmit({
      diagnosis: diagnosis.trim(),
      reasoning: reasoning.trim(),
      nextStep: nextStep.trim(),
    });
  };

  const patientMetaText = patient
    ? `${patient.displayName} · อายุ ${patient.age} ปี`
    : 'ผู้ป่วยจำลองประจำเคสปัจจุบัน';

  const backdropAnimClass = prefersReducedMotion
    ? ''
    : isExiting
      ? 'submission-backdrop-exit'
      : 'submission-backdrop-enter';

  const dialogAnimClass = prefersReducedMotion
    ? ''
    : isExiting
      ? 'submission-modal-exit'
      : 'submission-modal-enter';

  return (
    <div
      data-testid="submission-modal-backdrop"
      data-modal-state={renderState}
      aria-hidden={isExiting || undefined}
      className={`fixed inset-0 z-50 bg-[#031D22]/65 backdrop-blur-sm overflow-y-auto overscroll-contain select-text ${backdropAnimClass} ${
        isExiting ? 'pointer-events-none' : ''
      }`}
    >
      <div className="min-h-full w-full flex items-start sm:items-center justify-center px-3 pt-10 pb-8 sm:px-8 sm:py-12">
        {/* Clipboard Container with Top Clip Space */}
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="submission-modal-title"
          aria-describedby="submission-modal-subtitle"
          aria-busy={isEvaluating}
          tabIndex={-1}
          data-testid="submission-clipboard-dialog"
          className={`${dialogAnimClass} relative w-full max-w-[600px] mt-4 sm:mt-6 focus:outline-none`}
        >
          {/* Warm Cream Paper Clipboard Body */}
          <div
            className="submission-paper-surface relative rounded-[22px] border-[4px] border-[#D6BA77] sm:border-transparent shadow-[0_22px_54px_rgba(2,20,24,0.52),inset_0_0_0_1px_rgba(148,113,49,0.42)] px-4 pt-11 pb-5 sm:px-8 sm:pt-14 sm:pb-7"
          >
            {/* Inner hairline paper edge subtle warmth */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-[6px] rounded-[16px] border border-[#C9A86A]/35"
            />

            {/* Champagne Gold 9-Sliced Frame Overlay (Desktop / Tablet; decorative only) */}
            <div
              aria-hidden="true"
              data-testid="submission-board-frame"
              className="submission-board-frame-overlay hidden sm:block pointer-events-none select-none absolute -inset-[24px] z-10"
            />

            {/* Standalone Bronze Clipboard Clip Overlapping Top Center */}
            {!clipFailed && (
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute left-1/2 -translate-x-1/2 -top-[34px] sm:-top-[44px] z-20 w-[144px] sm:w-[186px]"
              >
                <img
                  src={SUBMISSION_ASSETS.clipboardClip}
                  alt=""
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={() => setClipFailed(true)}
                  className="w-full h-auto block drop-shadow-[0_6px_8px_rgba(36,22,6,0.34)]"
                />
              </div>
            )}

            {/* Modal Content Layer */}
            <div className="relative z-10 space-y-4 sm:space-y-5">
              {/* Header: Circular Patient Still Portrait + Title + Shared Music Toggle */}
              <header className="flex items-start sm:items-center justify-between gap-2.5 sm:gap-4 pb-3.5 border-b border-[#D7BE8F]/75">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <div className="relative w-13 h-13 sm:w-[64px] sm:h-[64px] rounded-full overflow-hidden shrink-0 border-[2.5px] border-[#C8A358] bg-[#EFE3CA] shadow-[0_3px_10px_rgba(64,44,14,0.18)] flex items-center justify-center">
                    {activePortraitSrc ? (
                      <img
                        src={activePortraitSrc}
                        alt={patient ? `ภาพผู้ป่วย ${patient.displayName}` : 'ภาพผู้ป่วย'}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        onError={() => setPortraitSrcIndex((prev) => prev + 1)}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <User className="w-7 h-7 text-[#8C6D38]" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h2
                      id="submission-modal-title"
                      className="text-lg sm:text-2xl font-bold text-[#153B40] tracking-tight leading-tight"
                    >
                      สรุปเคสก่อนส่ง
                    </h2>
                    <p
                      id="submission-modal-subtitle"
                      className="text-xs sm:text-[15px] font-medium text-[#5A462B] truncate"
                    >
                      {patientMetaText}
                    </p>
                  </div>
                </div>

                {/* Shared Background Music Toggle — always accessible while modal is open */}
                <div className="shrink-0 pt-0.5 sm:pt-0">
                  <MusicToggleButton
                    id="modal-music-toggle-btn"
                    variant="modal"
                    alignError="right"
                  />
                </div>
              </header>

              {/* Inline Pending Evaluation Status */}
              {isEvaluating && (
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="submission-pending-banner"
                  className="bg-[#EEF6F5] border border-[#8EBAB6] text-[#0E4A4F] text-xs sm:text-[13px] px-3.5 py-3 rounded-xl flex items-center gap-2.5"
                >
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[#0D5B61]" aria-hidden="true" />
                  <span className="font-semibold">
                    กำลังประเมินเคส… กรุณารอสักครู่ ระบบกำลังตรวจบทสนทนาและเหตุผลทางคลินิกของคุณ
                  </span>
                </div>
              )}

              {/* Inline Validation / API Error Alert (Preserves All 3 Draft Fields) */}
              {activeError && !isEvaluating && (
                <div
                  role="alert"
                  aria-live="assertive"
                  data-testid="submission-error-banner"
                  className="bg-[#FDF1EE] border border-[#D98E80] text-[#8B271B] text-xs sm:text-[13px] p-3.5 rounded-xl flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B43425]" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-semibold leading-relaxed">{activeError}</p>
                    {serverError && !validationError && (
                      <p className="text-[11px] sm:text-xs text-[#7D362A]">
                        ข้อมูลเคส บทสนทนา และคำตอบที่คุณพิมพ์ไว้ยังคงอยู่ สามารถกด “ส่งเพื่อประเมิน” อีกครั้งได้ทันที
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Form Fields */}
              <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-4">
                {/* Field 1: การวินิจฉัยหลัก */}
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="submission-diagnosis-input"
                      className="block text-[13px] sm:text-sm font-bold text-[#2C2217]"
                    >
                      1. การวินิจฉัยหลัก <span className="text-[#B53726]" aria-hidden="true">*</span>
                    </label>
                    <span className="text-[11px] text-[#7D6A4E] tabular-nums">
                      {diagnosis.length}/300
                    </span>
                  </div>
                  <input
                    ref={diagnosisInputRef}
                    id="submission-diagnosis-input"
                    type="text"
                    required
                    maxLength={300}
                    value={diagnosis}
                    onChange={(e) => handleFieldChange(setDiagnosis, e.target.value)}
                    placeholder="เช่น Acute Appendicitis, Influenza, COVID-19, Gastritis..."
                    className="w-full bg-[#FFFDF8] border border-[#D6C098] hover:border-[#BD9E68] focus:border-[#0E5C62] rounded-xl px-3.5 py-2.5 text-sm text-[#261D13] placeholder:text-[#9A876C] shadow-[inset_0_1px_2px_rgba(92,68,28,0.08)] focus:outline-none focus:ring-3 focus:ring-[#D9A748]/45 transition disabled:opacity-65 disabled:bg-[#F5ECD9]"
                    disabled={isEvaluating}
                  />
                </div>

                {/* Field 2: เหตุผลทางคลินิก */}
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="submission-reasoning-input"
                      className="block text-[13px] sm:text-sm font-bold text-[#2C2217]"
                    >
                      2. เหตุผลทางคลินิก <span className="text-[#B53726]" aria-hidden="true">*</span>
                    </label>
                    <span className="text-[11px] text-[#7D6A4E] tabular-nums">
                      {reasoning.length}/1500
                    </span>
                  </div>
                  <textarea
                    id="submission-reasoning-input"
                    required
                    rows={4}
                    maxLength={1500}
                    value={reasoning}
                    onChange={(e) => handleFieldChange(setReasoning, e.target.value)}
                    placeholder="ระบุความเชื่อมโยงของ Onset, Timeline, อาการสำคัญ, อาการร่วม, ประวัติเสี่ยง หรือ Pertinent Negatives ที่สนับสนุน..."
                    className="notebook-scroll w-full bg-[#FFFDF8] border border-[#D6C098] hover:border-[#BD9E68] focus:border-[#0E5C62] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed text-[#261D13] placeholder:text-[#9A876C] shadow-[inset_0_1px_2px_rgba(92,68,28,0.08)] focus:outline-none focus:ring-3 focus:ring-[#D9A748]/45 transition resize-y min-h-[96px] disabled:opacity-65 disabled:bg-[#F5ECD9]"
                    disabled={isEvaluating}
                  />
                </div>

                {/* Field 3: แผนขั้นต่อไป */}
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="submission-nextstep-input"
                      className="block text-[13px] sm:text-sm font-bold text-[#2C2217]"
                    >
                      3. แผนขั้นต่อไป <span className="text-[#B53726]" aria-hidden="true">*</span>
                    </label>
                    <span className="text-[11px] text-[#7D6A4E] tabular-nums">
                      {nextStep.length}/1500
                    </span>
                  </div>
                  <textarea
                    id="submission-nextstep-input"
                    required
                    rows={3}
                    maxLength={1500}
                    value={nextStep}
                    onChange={(e) => handleFieldChange(setNextStep, e.target.value)}
                    placeholder="เช่น การตรวจยืนยัน (ATK, Lab, Imaging), การประเมินสัญญาณอันตราย Red Flags, การให้คำแนะนำหรือส่งต่อ..."
                    className="notebook-scroll w-full bg-[#FFFDF8] border border-[#D6C098] hover:border-[#BD9E68] focus:border-[#0E5C62] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed text-[#261D13] placeholder:text-[#9A876C] shadow-[inset_0_1px_2px_rgba(92,68,28,0.08)] focus:outline-none focus:ring-3 focus:ring-[#D9A748]/45 transition resize-y min-h-[82px] disabled:opacity-65 disabled:bg-[#F5ECD9]"
                    disabled={isEvaluating}
                  />
                </div>

                {/* Footer Action Buttons: Dark Teal Secondary + Raised Gold Primary */}
                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#D7BE8F]/75">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isEvaluating}
                    className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B5257] hover:bg-[#084246] active:translate-y-[1px] text-[#FAF4E8] border border-[#073A3E] shadow-[0_3px_0_#052B2E,0_6px_14px_rgba(5,43,46,0.22)] text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap transition cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#E5B85B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF1DF] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:translate-y-0"
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>กลับไปซักประวัติต่อ</span>
                  </button>

                  <button
                    id="submit-and-evaluate-btn"
                    type="submit"
                    disabled={isEvaluating}
                    className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-b from-[#F8D678] via-[#EAB241] to-[#D69424] hover:from-[#FADD8B] hover:via-[#F0BC4D] hover:to-[#DE9D2B] active:translate-y-[1px] text-[#2B1904] border border-[#B97B17] shadow-[inset_0_1px_0_rgba(255,250,232,0.85),0_3px_0_#9B6510,0_8px_18px_rgba(125,80,12,0.28)] text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0D5B61] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF1DF] disabled:opacity-65 disabled:cursor-not-allowed disabled:active:translate-y-0"
                  >
                    {isEvaluating ? (
                      <>
                        <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                        <span>กำลังประเมินเคส…</span>
                      </>
                    ) : serverError ? (
                      <>
                        <RotateCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>ส่งเพื่อประเมิน</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>ส่งเพื่อประเมิน</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
