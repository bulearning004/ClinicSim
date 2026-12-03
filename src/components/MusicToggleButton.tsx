import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useBackgroundMusic } from '../context/BackgroundMusicContext.js';

export type MusicToggleVariant = 'landing' | 'header' | 'floating' | 'modal' | 'light';

interface MusicToggleButtonProps {
  id?: string;
  variant?: MusicToggleVariant;
  alignError?: 'left' | 'right' | 'center';
  className?: string;
}

export const MusicToggleButton: React.FC<MusicToggleButtonProps> = ({
  id,
  variant = 'header',
  alignError = 'right',
  className = '',
}) => {
  const { isPlaying, errorMessage, toggleMusic } = useBackgroundMusic();

  const variantClasses: Record<MusicToggleVariant, string> = {
    landing:
      'min-h-[40px] px-4 py-2 rounded-full bg-[#062831]/85 hover:bg-[#0c4654] text-teal-50 border border-teal-300/25 text-xs sm:text-sm font-medium focus-visible:ring-2 focus-visible:ring-[#FFF3A1] focus-visible:ring-offset-2 focus-visible:ring-offset-[#083945]',
    header:
      'min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-full bg-[#062E37]/90 hover:bg-[#0B4954] text-[#F5EFE0] border border-[#E7C67C]/35 text-xs sm:text-sm font-medium focus-visible:ring-2 focus-visible:ring-[#FFF3A1] focus-visible:ring-offset-2 focus-visible:ring-offset-[#04262F]',
    floating:
      'min-h-[40px] px-3.5 py-2 rounded-full bg-[#04232B]/85 hover:bg-[#093D4A] text-[#F7F2E6] border border-[#E8CA82]/40 backdrop-blur-xs shadow-[0_6px_18px_rgba(2,18,22,0.45)] text-xs sm:text-sm font-medium focus-visible:ring-2 focus-visible:ring-[#FFF3A1] focus-visible:ring-offset-2 focus-visible:ring-offset-[#062a33]',
    modal:
      'min-h-[36px] px-3 py-1.5 rounded-full bg-[#F5E7CA] hover:bg-[#EDD8AF] text-[#352611] border border-[#C9A660] text-xs font-semibold shadow-2xs focus-visible:ring-2 focus-visible:ring-[#0D5B61] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF1DF]',
    light:
      'min-h-[36px] px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs sm:text-sm font-medium focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white',
  };

  const iconOnClass =
    variant === 'modal'
      ? 'text-[#0E5B61]'
      : variant === 'light'
        ? 'text-blue-600'
        : 'text-amber-300';

  const iconOffClass =
    variant === 'modal'
      ? 'text-[#876D43]'
      : variant === 'light'
        ? 'text-slate-500'
        : 'text-teal-200/80';

  const errorAlignClass =
    alignError === 'left'
      ? 'items-start text-left'
      : alignError === 'center'
        ? 'items-center text-center'
        : 'items-end text-right';

  const errorTextClass =
    variant === 'modal'
      ? 'text-[#9A2D1E] bg-[#FDF1EE] border border-[#DF9D90] px-2 py-0.5 rounded-md'
      : variant === 'light'
        ? 'text-rose-700'
        : 'text-amber-200/95 bg-[#04232B]/90 border border-amber-300/30 px-2 py-0.5 rounded-md';

  return (
    <div className={`relative inline-flex flex-col ${errorAlignClass} gap-1 ${className}`}>
      <button
        id={id}
        type="button"
        data-testid="music-toggle-btn"
        onClick={() => {
          void toggleMusic();
        }}
        aria-pressed={isPlaying}
        aria-label={isPlaying ? 'ปิดเพลงพื้นหลัง' : 'เปิดเพลงพื้นหลัง'}
        className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none ${variantClasses[variant]}`}
      >
        {isPlaying ? (
          <>
            <Volume2 className={`w-4 h-4 shrink-0 ${iconOnClass}`} aria-hidden="true" />
            <span>ปิดเพลง</span>
          </>
        ) : (
          <>
            <VolumeX className={`w-4 h-4 shrink-0 ${iconOffClass}`} aria-hidden="true" />
            <span>เปิดเพลง</span>
          </>
        )}
      </button>

      {errorMessage && (
        <p
          role="status"
          data-testid="music-toggle-error"
          className={`text-[11px] leading-snug max-w-[240px] ${errorTextClass}`}
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
};
