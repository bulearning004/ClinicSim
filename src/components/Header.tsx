import React from 'react';
import { Activity, CheckCircle2, RotateCcw } from 'lucide-react';
import { SimulationState } from '../types.js';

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
  questionCount,
  maxQuestions,
  onSubmitClick,
  onRestartClick,
}) => {
  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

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
      <div className="flex items-center space-x-3 sm:space-x-6">
        {state === 'ACTIVE' && (
          <>
            <div className="hidden xs:flex flex-col items-center">
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
                Time Elapsed
              </p>
              <p className="font-mono text-xs sm:text-sm font-bold text-slate-700">
                {formatTime(elapsedSeconds)}
              </p>
            </div>

            <div className="hidden sm:block h-6 w-[1px] bg-slate-200" />

            <div className="hidden xs:flex flex-col items-center">
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
                Questions
              </p>
              <p className="font-mono text-xs sm:text-sm font-bold text-slate-700">
                {questionCount} <span className="text-slate-400 font-normal">/ {maxQuestions}</span>
              </p>
            </div>

            <div className="h-6 w-[1px] bg-slate-200" />

            <button
              id="header-submit-case-btn"
              onClick={onSubmitClick}
              className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 active:scale-98 transition-all text-white px-3 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium shadow-xs cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>สรุปผล & ส่งการวินิจฉัย</span>
            </button>
          </>
        )}

        {state === 'COMPLETED' && (
          <button
            id="header-restart-btn"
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
