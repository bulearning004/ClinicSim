import React, { useState } from 'react';
import { Activity, CheckCircle2, RotateCcw } from 'lucide-react';
import { SimulationState } from '../types.js';
import { INTERVIEW_ASSETS } from '../data/interviewAssets.js';
import { MusicToggleButton } from './MusicToggleButton.js';

interface HeaderProps {
  state: SimulationState;
  elapsedSeconds: number;
  questionCount: number;
  maxQuestions: number;
  onSubmitClick: () => void;
  onRestartClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  state,
  elapsedSeconds,
  onSubmitClick,
  onRestartClick,
}) => {
  const [logoError, setLogoError] = useState(false);

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Game-styled compact dark-teal header strictly for the ACTIVE interview screen
  if (state === 'ACTIVE') {
    return (
      <header
        data-testid="interview-header"
        className="relative z-30 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-6 lg:px-8 py-2 sm:py-0 min-h-14 sm:h-16 bg-[#04262F]/70 backdrop-blur-xs border-b border-[#F2D591]/20 shrink-0 select-none"
      >
        {/* Left: ClinSim AI Logo + ห้องซักประวัติ */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {!logoError ? (
            <img
              src={INTERVIEW_ASSETS.clinicLogo}
              alt="ClinSim AI"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setLogoError(true)}
              className="h-7 sm:h-10 lg:h-11 w-auto shrink-0 object-contain drop-shadow-[0_3px_6px_rgba(2,18,22,0.5)]"
            />
          ) : (
            <span className="font-extrabold text-base sm:text-xl tracking-tight whitespace-nowrap shrink-0">
              <span className="text-[#FFE1B3]">ClinSim</span>{' '}
              <span className="text-[#FF7838]">AI</span>
            </span>
          )}

          <span
            aria-hidden="true"
            className="h-5 w-px bg-[#F2D591]/30 shrink-0 hidden sm:inline-block"
          />

          <h1 className="text-xs sm:text-base lg:text-lg font-bold text-[#FFF5D6] tracking-tight truncate">
            ห้องซักประวัติ
          </h1>
        </div>

        {/* Right: Quiet Timer + Music Toggle + Gold/Yellow Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 ml-auto">
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-[#CFE7E2] pr-1 tabular-nums">
            <span className="text-[#9AC5BE]">เวลา</span>
            <span className="font-mono font-semibold text-[#FFF4D2]">
              {formatTime(elapsedSeconds)}
            </span>
          </div>

          <MusicToggleButton
            id="interview-music-toggle-btn"
            variant="header"
            alignError="right"
          />

          <button
            id="header-restart-btn"
            type="button"
            onClick={onRestartClick}
            title="เริ่มใหม่"
            aria-label="เริ่มใหม่"
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-4 py-1.5 rounded-full bg-gradient-to-b from-[#FCE9B2] via-[#EFC268] to-[#D69B38] text-[#2A1905] font-bold text-xs sm:text-sm border border-[#FFF4CE] shadow-[-2px_3px_0_#8C5210,0_6px_14px_rgba(2,18,22,0.35)] hover:brightness-105 active:translate-y-[2px] active:shadow-[-1px_1px_0_#8C5210] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFF3A1] focus-visible:ring-offset-2 focus-visible:ring-offset-[#052932] transition-transform duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>เริ่มใหม่</span>
          </button>

          <button
            id="header-submit-case-btn"
            type="button"
            onClick={onSubmitClick}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-5 py-1.5 rounded-full bg-gradient-to-b from-[#FFF066] via-[#FFCA14] to-[#FFA600] text-[#1C1400] font-bold text-xs sm:text-sm border border-[#FFF6B3] shadow-[-2px_3px_0_#C94D08,0_6px_16px_rgba(2,18,22,0.4)] hover:brightness-105 active:translate-y-[2px] active:shadow-[-1px_1px_0_#C94D08] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFF3A1] focus-visible:ring-offset-2 focus-visible:ring-offset-[#052932] transition-transform duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 hidden sm:inline-block" aria-hidden="true" />
            <span>สรุปผลและส่งการวินิจฉัย</span>
          </button>
        </div>
      </header>
    );
  }

  // Game-styled compact dark-teal header for the COMPLETED evaluation folder screen
  if (state === 'COMPLETED') {
    return (
      <header
        data-testid="evaluation-header"
        className="relative z-30 flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8 h-14 sm:h-16 bg-[#04262F]/70 backdrop-blur-xs border-b border-[#F2D591]/20 shrink-0 select-none"
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {!logoError ? (
            <img
              src={INTERVIEW_ASSETS.clinicLogo}
              alt="ClinSim AI"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setLogoError(true)}
              className="h-8 sm:h-10 lg:h-11 w-auto shrink-0 object-contain drop-shadow-[0_3px_6px_rgba(2,18,22,0.5)]"
            />
          ) : (
            <span className="font-extrabold text-base sm:text-xl tracking-tight whitespace-nowrap shrink-0">
              <span className="text-[#FFE1B3]">ClinSim</span>{' '}
              <span className="text-[#FF7838]">AI</span>
            </span>
          )}

          <span
            aria-hidden="true"
            className="h-5 w-px bg-[#F2D591]/30 shrink-0 hidden sm:inline-block"
          />

          <span className="text-xs sm:text-base font-bold text-[#FFF5D6] tracking-tight truncate">
            แฟ้มทบทวนเคส
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <MusicToggleButton
            id="evaluation-music-toggle-btn"
            variant="header"
            alignError="right"
          />

          <button
            id="header-restart-btn"
            type="button"
            onClick={onRestartClick}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 sm:px-4 py-1.5 rounded-full bg-[#0A4A50]/90 hover:bg-[#0D5B62] text-[#FFF4D6] border border-[#E7C67C]/45 text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFF3A1] focus-visible:ring-offset-2 focus-visible:ring-offset-[#04262F]"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>เริ่มเคสใหม่</span>
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="flex items-center justify-between px-4 sm:px-8 h-16 bg-white border-b border-slate-200 sticky top-0 z-30 select-none">
      {/* Brand & Title */}
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-xs">
          <Activity className="w-4 h-4 text-white stroke-[2.5]" />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-2">
          <h1 className="font-bold text-base sm:text-lg tracking-tight text-slate-800">
            ClinSim
          </h1>
          <span className="hidden sm:inline text-slate-300 font-light">|</span>
          <span className="text-xs sm:text-sm font-normal text-slate-500">
            History Taking & Diagnostic Reasoning
          </span>
        </div>
      </div>

      {/* Session Controls / Stats */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        <MusicToggleButton
          id="briefing-music-toggle-btn"
          variant="light"
          alignError="right"
        />
        {state === 'WAITING_ROOM' && (
          <>
            <span className="hidden sm:inline text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
              ห้องพักรอตรวจ
            </span>
            <button
              id="header-restart-btn"
              type="button"
              onClick={onRestartClick}
              className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>เริ่มเคสใหม่</span>
            </button>
          </>
        )}

        {state === 'BRIEFING' && (
          <>
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
              แฟ้มผู้ป่วยก่อนเข้าห้องตรวจ
            </span>
            <button
              id="header-restart-btn"
              type="button"
              onClick={onRestartClick}
              className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>เริ่มเคสใหม่</span>
            </button>
          </>
        )}

        {state === 'COMPLETED' && (
          <button
            id="header-restart-btn"
            type="button"
            onClick={onRestartClick}
            className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>เริ่มเคสใหม่</span>
          </button>
        )}
      </div>
    </header>
  );
};
