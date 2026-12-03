import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Loader2,
  Mic,
  MicOff,
  Square,
  Volume2,
  VolumeX,
  AlertCircle,
  Info,
} from 'lucide-react';
import { ConversationMessage } from '../types.js';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.js';
import { INTERVIEW_ASSETS } from '../data/interviewAssets.js';

interface ChatPanelProps {
  messages: ConversationMessage[];
  isLoading: boolean;
  onSendMessage: (question: string) => void;
  questionCount: number;
  maxQuestions: number;
  onFinishCase: () => void;
  isPatientTtsEnabled: boolean;
  isSpeechSynthesisSupported: boolean;
  isSpeaking: boolean;
  speakingMessageId: string | null;
  isMuted: boolean;
  onReplayMessage: (message: ConversationMessage) => void;
  onStopSpeech: () => void;
  onToggleMute: () => void;
  revealingMessageId?: string | null;
  revealedContent?: string;
  onSkipReveal?: () => void;
}

const QUICK_PROMPT_SUGGESTIONS = [
  'เริ่มมีอาการมาตั้งแต่เมื่อไหร่ ค่อยๆ เป็นหรือเป็นฉับพลัน?',
  'มีไข้หรือหนาวสั่นไหม วัดอุณหภูมิได้เท่าไหร่?',
  'ปวดหรือเจ็บบริเวณไหน มีอาการปวดร้าวไปที่อื่นไหม?',
  'มีอาการไอ เจ็บคอ มีน้ำมูก หรือหอบเหนื่อยไหม?',
  'มีคลื่นไส้ อาเจียน ท้องเสีย หรือเบื่ออาหารไหม?',
  'มีโรคประจำตัว ยาที่ทานประจำ หรือประวัติแพ้ยาไหม?',
];

const NEAR_BOTTOM_THRESHOLD_PX = 96;

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  isLoading,
  onSendMessage,
  questionCount,
  maxQuestions,
  onFinishCase,
  isPatientTtsEnabled,
  isSpeechSynthesisSupported,
  isSpeaking,
  speakingMessageId,
  isMuted,
  onReplayMessage,
  onStopSpeech,
  onToggleMute,
  revealingMessageId = null,
  revealedContent = '',
  onSkipReveal,
}) => {
  const [input, setInput] = useState('');
  const [dismissedCompatNotice, setDismissedCompatNotice] = useState(false);
  const [flipchartFailed, setFlipchartFailed] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef<boolean>(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSubmittedRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });

  const isLimitReached = questionCount >= maxQuestions;

  const handleTranscriptChange = useCallback((combinedText: string) => {
    setInput(combinedText);
  }, []);

  const {
    isSupported: isSpeechRecognitionSupported,
    isListening,
    interimTranscript,
    error: speechError,
    startListening,
    stopListening,
    abortListening,
    resetTranscript,
    clearError,
  } = useSpeechRecognition({
    lang: 'th-TH',
    maxLength: 500,
    onTranscriptChange: handleTranscriptChange,
    onStart: onStopSpeech,
  });

  const handleMessagesScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom <= NEAR_BOTTOM_THRESHOLD_PX;
  }, []);

  // Follow new messages and reply reveal chunks ONLY when the learner is near the bottom
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !isNearBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, isLoading, revealedContent]);

  // Stop active listening if turn limit is reached or chat becomes busy
  useEffect(() => {
    if ((isLimitReached || isLoading) && isListening) {
      stopListening();
    }
  }, [isLimitReached, isLoading, isListening, stopListening]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading || isLimitReached) return;

    // Prevent rapid duplicate submissions (e.g., double click or rapid Enter press)
    const now = Date.now();
    if (
      lastSubmittedRef.current.text === trimmed &&
      now - lastSubmittedRef.current.time < 1200
    ) {
      return;
    }
    lastSubmittedRef.current = { text: trimmed, time: now };

    // Abort any active speech recognition immediately so trailing events don't refill input
    if (isListening) {
      abortListening();
    }
    resetTranscript();
    clearError();

    // Snap back to bottom when the learner actively asks a new question
    isNearBottomRef.current = true;
    onSendMessage(trimmed);
    setInput('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isListening) {
      stopListening();
    }
    setInput(e.target.value);
  };

  const handleMicToggle = () => {
    if (isLoading || isLimitReached) return;

    if (isListening) {
      stopListening();
      inputRef.current?.focus();
    } else {
      onStopSpeech();
      clearError();
      startListening(input);
    }
  };

  const handleQuickPromptClick = (prompt: string) => {
    if (isLoading || isLimitReached) return;
    if (isListening) {
      stopListening();
    }
    setInput(prompt);
    inputRef.current?.focus();
  };

  return (
    <section
      data-testid="interview-chat-column"
      aria-label="บันทึกการซักประวัติและช่องส่งคำถาม"
      className="flex-1 flex flex-col min-w-0 min-h-0 gap-2 sm:gap-3 overflow-hidden"
    >
      {/* Spiral Flipchart Notebook Container */}
      <div
        data-testid="flipchart-notebook"
        className="relative flex-1 min-h-0 flex flex-col"
      >
        {/* Desktop Full Flipchart Artwork Layer */}
        {!flipchartFailed && (
          <img
            src={INTERVIEW_ASSETS.flipchartFrame}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setFlipchartFailed(true)}
            className="hidden lg:block absolute inset-0 z-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_14px_28px_rgba(2,18,24,0.44)]"
          />
        )}

        {/* Mobile Illustrated Spiral Top Cap (preserves ring proportions on narrow viewports) */}
        {!flipchartFailed ? (
          <div
            aria-hidden="true"
            data-testid="mobile-flipchart-top"
            className="lg:hidden relative w-full overflow-hidden shrink-0 pointer-events-none select-none"
            style={{ aspectRatio: '1536 / 176' }}
          >
            <img
              src={INTERVIEW_ASSETS.flipchartFrame}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setFlipchartFailed(true)}
              className="w-[111%] max-w-none -ml-[5.4%] h-auto block"
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="lg:hidden h-3 w-full rounded-t-2xl bg-[#D9B484] shrink-0"
          />
        )}

        {/* Paper Safe Area (desktop aligns inside rings & stacked edges; mobile uses matching cream paper) */}
        <div
          className={`relative z-10 flex-1 min-h-0 flex flex-col ${
            flipchartFailed
              ? 'bg-[#F8E6D9] border-2 border-b-4 border-[#D9B484] rounded-b-2xl lg:rounded-2xl shadow-[0_10px_24px_rgba(2,18,24,0.38)] px-4 py-3 lg:px-7 lg:py-5'
              : 'bg-[#F8E6D9] lg:bg-transparent border-x-2 border-b-[4px] border-[#D9B484] lg:border-0 rounded-b-2xl lg:rounded-none shadow-[0_8px_20px_rgba(2,18,24,0.36)] lg:shadow-none px-3.5 pt-2 pb-2.5 sm:px-5 sm:pt-2.5 sm:pb-3 lg:pt-[11.2%] lg:pl-[8.4%] lg:pr-[9.6%] lg:pb-[5.4%]'
          }`}
        >
          {/* Fixed Notebook Header Above Scrollable Message Area */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-[#E2C6A4]">
            <h2 className="text-sm sm:text-base lg:text-lg font-bold text-[#2F1A0B] tracking-tight">
              บันทึกการซักประวัติ
            </h2>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Voice Output Controls (kept hidden while patient TTS is disabled) */}
              {isPatientTtsEnabled && isSpeechSynthesisSupported && (
                <div className="flex items-center gap-1.5">
                  {isSpeaking && (
                    <button
                      type="button"
                      onClick={onStopSpeech}
                      aria-label="หยุดเสียงผู้ป่วย"
                      title="หยุดเสียงผู้ป่วย"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-rose-100 text-rose-800 border border-rose-300 hover:bg-rose-200 transition-colors cursor-pointer"
                    >
                      <Square className="w-2.5 h-2.5 fill-current" />
                      <span>หยุดเสียง</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={isMuted ? 'เปิดเสียงอ่านคำตอบผู้ป่วย' : 'ปิดเสียงอ่านคำตอบผู้ป่วย'}
                    aria-pressed={isMuted}
                    title={isMuted ? 'เปิดเสียงอ่านอัตโนมัติ' : 'ปิดเสียงอ่านอัตโนมัติ'}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                      isMuted
                        ? 'bg-[#EFE0CF] text-[#6E5035] border-[#D7BC9C]'
                        : 'bg-[#0D4D58] text-white border-[#0D4D58]'
                    }`}
                  >
                    {isMuted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {isMuted ? 'ปิดเสียงผู้ป่วย' : 'เสียงผู้ป่วย: เปิด'}
                    </span>
                  </button>
                </div>
              )}

              <span
                data-testid="interview-question-counter"
                className="text-xs sm:text-sm font-semibold text-[#6F4A26] tabular-nums whitespace-nowrap shrink-0"
              >
                คำถาม {questionCount} / {maxQuestions}
              </span>
            </div>
          </div>

          {/* ONLY Scrollable Message Area Inside the Notebook */}
          <div
            ref={scrollContainerRef}
            onScroll={handleMessagesScroll}
            data-testid="interview-message-scroll"
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain notebook-scroll pr-1.5 space-y-3 sm:space-y-3.5"
          >
            {messages.length === 0 ? (
              <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-center px-4 py-6 space-y-2">
                <p className="text-sm sm:text-base font-bold text-[#3A220D]">
                  ผู้ป่วยพร้อมรับการซักประวัติแล้ว
                </p>
                <p className="text-xs sm:text-sm text-[#6F4C2B] max-w-md leading-relaxed">
                  พิมพ์คำถามหรือกดปุ่มไมโครโฟนด้านล่างเพื่อซักประวัติด้วยเสียงภาษาไทย ข้อความการสนทนาจะถูกบันทึกไว้ในสมุดนี้
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isThisMessageSpeaking =
                  msg.role === 'patient' && isSpeaking && speakingMessageId === msg.id;
                const isThisMessageRevealing =
                  msg.role === 'patient' && revealingMessageId === msg.id;
                const displayText = isThisMessageRevealing ? revealedContent : msg.content;
                const isLearner = msg.role === 'learner';

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isLearner ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[90%] sm:max-w-[82%] px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl text-sm sm:text-[15px] leading-relaxed select-text ${
                        isLearner
                          ? 'bg-[#0D4D58] text-[#FFFDF8] rounded-tr-sm shadow-[0_2px_8px_rgba(6,42,51,0.18)]'
                          : 'bg-[#FFFDF9] text-[#281608] border border-[#E4CAA9] rounded-tl-sm shadow-[0_2px_6px_rgba(92,58,24,0.08)]'
                      }`}
                    >
                      <div
                        className={`flex items-center justify-between gap-3 mb-1 text-[11px] ${
                          isLearner ? 'text-[#BCE3DD]' : 'text-[#845E38]'
                        }`}
                      >
                        <span className="font-semibold">
                          {isLearner ? 'คุณ (ผู้ซักประวัติ)' : 'ผู้ป่วย'}
                        </span>
                        <span className="font-mono text-[10px] tabular-nums">{msg.timestamp}</span>
                      </div>

                      <p className="whitespace-pre-line break-words">{displayText}</p>

                      {isThisMessageRevealing && onSkipReveal && (
                        <div className="mt-2 pt-1.5 border-t border-[#EBD6BC] flex items-center justify-end">
                          <button
                            id="skip-reply-reveal-btn"
                            type="button"
                            onClick={onSkipReveal}
                            className="text-xs font-semibold text-[#0D5A66] hover:text-[#083D46] hover:bg-[#F3E5D2] px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                          >
                            แสดงทั้งหมด
                          </button>
                        </div>
                      )}

                      {/* Voice Playback Control on Patient Messages Only (hidden when patient TTS is disabled) */}
                      {isPatientTtsEnabled && msg.role === 'patient' && (
                        <div className="mt-2 pt-2 border-t border-[#EBD6BC] flex items-center justify-between gap-2">
                          {isThisMessageSpeaking ? (
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-flex items-center gap-0.5 h-3.5"
                                aria-hidden="true"
                              >
                                <span className="w-0.5 h-3 bg-[#0D5A66] rounded-full voice-wave-bar voice-wave-bar-1" />
                                <span className="w-0.5 h-3.5 bg-[#0D5A66] rounded-full voice-wave-bar voice-wave-bar-2" />
                                <span className="w-0.5 h-2.5 bg-[#0D5A66] rounded-full voice-wave-bar voice-wave-bar-3" />
                              </span>
                              <span className="text-[11px] text-[#0D5A66] font-medium">
                                กำลังพูด...
                              </span>
                              <button
                                type="button"
                                onClick={onStopSpeech}
                                aria-label="หยุดการเล่นเสียงข้อความนี้"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                              >
                                <Square className="w-2.5 h-2.5 fill-current" />
                                <span>หยุด</span>
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onReplayMessage(msg)}
                              disabled={!isSpeechSynthesisSupported}
                              aria-label="ฟังเสียงคำตอบผู้ป่วยซ้ำ"
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium text-[#6F4C2B] hover:text-[#0D5A66] hover:bg-[#F3E5D2] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                              {isSpeechSynthesisSupported ? (
                                <Volume2 className="w-3.5 h-3.5" />
                              ) : (
                                <VolumeX className="w-3.5 h-3.5" />
                              )}
                              <span>ฟังเสียงซ้ำ</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* Awaiting AI Response Indicator */}
            {isLoading && (
              <div className="flex items-start" role="status" aria-live="polite">
                <div className="bg-[#FFFDF9] border border-[#E4CAA9] px-3.5 py-2.5 rounded-2xl rounded-tl-sm shadow-2xs flex items-center gap-2 text-xs sm:text-sm text-[#5C3A1B]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0D5A66]" aria-hidden="true" />
                  <span>ผู้ป่วยกำลังตอบ…</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dedicated Bottom Composer Bar OUTSIDE the Notebook */}
      <div
        data-testid="interview-composer-bar"
        className="shrink-0 bg-[#042831]/90 backdrop-blur-xs border border-[#EBC980]/35 rounded-2xl p-2 sm:p-3 shadow-[0_8px_22px_rgba(2,18,24,0.42)] space-y-2"
      >
        {/* Compact Quick Question Prompts (hidden on tiny mobile heights to keep keyboard room) */}
        {!isLimitReached && (
          <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
            <span className="text-[11px] text-[#B7DDD6] font-medium shrink-0 pr-0.5">
              แนวทางคำถาม:
            </span>
            {QUICK_PROMPT_SUGGESTIONS.map((suggestion, index) => (
              <button
                key={index}
                type="button"
                onClick={() => handleQuickPromptClick(suggestion)}
                className="shrink-0 bg-[#0A3E4A] hover:bg-[#105362] border border-[#F2D591]/25 text-[#F6E9C9] px-2.5 py-1 rounded-full text-[11px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF3A1]"
              >
                {suggestion.slice(0, 24)}…
              </button>
            ))}
          </div>
        )}

        {/* Browser Compatibility Fallback Notice (non-blocking) */}
        {!isSpeechRecognitionSupported && !dismissedCompatNotice && !isLimitReached && (
          <div
            role="status"
            className="bg-[#0A3A46] border border-[#F2D591]/25 rounded-xl px-3 py-1.5 text-[11px] text-[#DFF2EE] flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Info className="w-3.5 h-3.5 text-[#F2D591] shrink-0" aria-hidden="true" />
              <span>
                เบราว์เซอร์นี้ไม่รองรับการพิมพ์ด้วยเสียง — สามารถพิมพ์คำถามได้ตามปกติ
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDismissedCompatNotice(true)}
              className="text-[#FFE29C] hover:text-white font-semibold shrink-0 px-1 cursor-pointer"
            >
              ปิด
            </button>
          </div>
        )}

        {/* Speech Recognition Error Banner */}
        {speechError && !isLimitReached && (
          <div
            role="alert"
            className="bg-rose-950/90 border border-rose-400/50 rounded-xl px-3 py-1.5 text-xs text-rose-100 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" aria-hidden="true" />
              <span>{speechError}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              className="text-rose-200 hover:text-white font-semibold text-[11px] shrink-0 px-1.5 cursor-pointer"
            >
              ปิด
            </button>
          </div>
        )}

        {/* Active Recording Status & Waveform Animation */}
        {isListening && !isLimitReached && (
          <div
            role="status"
            aria-live="polite"
            className="bg-rose-950/85 border border-rose-400/50 rounded-xl px-3 py-1.5 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center gap-0.5 h-4 shrink-0" aria-hidden="true">
                <span className="w-1 h-2.5 bg-rose-400 rounded-full voice-wave-bar voice-wave-bar-1" />
                <span className="w-1 h-4 bg-rose-300 rounded-full voice-wave-bar voice-wave-bar-2" />
                <span className="w-1 h-3 bg-rose-400 rounded-full voice-wave-bar voice-wave-bar-3" />
                <span className="w-1 h-4 bg-rose-300 rounded-full voice-wave-bar voice-wave-bar-4" />
                <span className="w-1 h-2.5 bg-rose-400 rounded-full voice-wave-bar voice-wave-bar-5" />
              </div>

              <div className="text-xs text-rose-100 min-w-0">
                <span className="font-semibold">กำลังฟังเสียงภาษาไทย…</span>
                {interimTranscript ? (
                  <span className="ml-1.5 text-rose-200 truncate hidden sm:inline">
                    &ldquo;{interimTranscript}&rdquo;
                  </span>
                ) : (
                  <span className="ml-1.5 text-rose-200/80 hidden sm:inline">
                    พูดคำถามและแก้ไขข้อความก่อนส่งได้
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                stopListening();
                inputRef.current?.focus();
              }}
              className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-500 text-white px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors shrink-0 cursor-pointer"
            >
              <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
              <span>หยุดอัดเสียง</span>
            </button>
          </div>
        )}

        {isLimitReached ? (
          <div className="bg-[#FCE8BE] border border-[#E2B463] rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[#3A210B] text-xs sm:text-sm font-medium">
            <span>คุณซักถามครบตามจำนวนโควตา {maxQuestions} คำถามแล้ว กรุณากดสรุปผลและส่งการวินิจฉัย</span>
            <button
              type="button"
              onClick={onFinishCase}
              className="inline-flex items-center justify-center min-h-[40px] px-4 py-1.5 rounded-full bg-gradient-to-b from-[#FFF066] via-[#FFCA14] to-[#FFA600] text-[#1C1400] font-bold text-xs sm:text-sm border border-[#FFF6B3] shadow-[-2px_3px_0_#C94D08] cursor-pointer whitespace-nowrap shrink-0"
            >
              สรุปผลและส่งการวินิจฉัย
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <button
              id="chat-mic-btn"
              type="button"
              onClick={handleMicToggle}
              disabled={!isSpeechRecognitionSupported || isLoading}
              aria-label={
                !isSpeechRecognitionSupported
                  ? 'เบราว์เซอร์ไม่รองรับการรับรู้เสียงพูด'
                  : isListening
                    ? 'หยุดการบันทึกเสียง'
                    : 'พูดคำถามด้วยเสียงภาษาไทย'
              }
              aria-pressed={isListening}
              title={
                !isSpeechRecognitionSupported
                  ? 'เบราว์เซอร์ไม่รองรับการรับรู้เสียงพูด'
                  : isListening
                    ? 'คลิกเพื่อหยุดอัดเสียง'
                    : 'พูดคำถามด้วยเสียงภาษาไทย (th-TH)'
              }
              className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 transition-all border cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFF3A1] ${
                !isSpeechRecognitionSupported
                  ? 'bg-[#083440] border-[#45727B]/40 text-[#5B868F]'
                  : isListening
                    ? 'bg-rose-600 hover:bg-rose-500 border-rose-300 text-white shadow-sm ring-2 ring-rose-300/60'
                    : 'bg-[#0A3E4A] hover:bg-[#105362] border-[#EBC980]/45 text-[#FFEBB5] disabled:opacity-50'
              }`}
            >
              {!isSpeechRecognitionSupported ? (
                <MicOff className="w-4 h-4" aria-hidden="true" />
              ) : isListening ? (
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Mic className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <label htmlFor="chat-question-input" className="sr-only">
              พิมพ์คำถามซักประวัติผู้ป่วย
            </label>
            <input
              ref={inputRef}
              id="chat-question-input"
              type="text"
              value={input}
              onChange={handleInputChange}
              maxLength={500}
              placeholder={
                isListening
                  ? 'กำลังรับฟังเสียงภาษาไทย…'
                  : 'พิมพ์คำถามเพื่อซักประวัติผู้ป่วย…'
              }
              className={`flex-1 min-w-0 min-h-[44px] bg-[#FFFDF8] border rounded-xl px-3.5 sm:px-4 py-2 text-base sm:text-sm text-[#241407] placeholder-[#8A6F54] focus:ring-2 outline-none transition ${
                isListening
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                  : 'border-[#DFBE8F] hover:border-[#F0D39B] focus:border-[#FFCA14] focus:ring-[#FFF099]/50'
              }`}
              disabled={isLoading}
            />

            <button
              id="chat-send-btn"
              type="submit"
              disabled={!input.trim() || isLoading}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 sm:px-5 py-2 rounded-xl bg-gradient-to-b from-[#FFF066] via-[#FFCA14] to-[#FFA600] hover:brightness-105 active:translate-y-[2px] disabled:from-[#375962] disabled:via-[#315058] disabled:to-[#2B464E] disabled:text-[#96B3BA] disabled:border-[#496F78] disabled:shadow-none text-[#1C1400] font-bold text-sm border border-[#FFF6B3] shadow-[-2px_3px_0_#C94D08,0_6px_14px_rgba(2,18,24,0.32)] transition-all shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFF3A1] whitespace-nowrap"
            >
              <span>ส่งคำถาม</span>
              <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
