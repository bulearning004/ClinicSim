import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface EducationalDisclaimerProps {
  variant?: 'light' | 'landing';
}

export const EducationalDisclaimer: React.FC<EducationalDisclaimerProps> = ({
  variant = 'light',
}) => {
  const isLanding = variant === 'landing';

  return (
    <footer
      data-testid="educational-disclaimer"
      className={`py-2.5 px-4 text-center text-[11px] sm:text-xs flex items-center justify-center gap-2 shrink-0 select-none leading-snug ${
        isLanding
          ? 'bg-[#062730] border-t border-teal-800/70 text-teal-100/90'
          : 'bg-white border-t border-slate-200/80 text-slate-500'
      }`}
    >
      <ShieldCheck
        className={`w-3.5 h-3.5 shrink-0 ${isLanding ? 'text-amber-300/90' : 'text-slate-400'}`}
        aria-hidden="true"
      />
      <span>
        เพื่อการศึกษาทางคลินิกเท่านั้น ไม่ใช่เครื่องมือวินิจฉัยทางการแพทย์จริง และห้ามป้อนข้อมูลผู้ป่วยจริงเข้าสู่ระบบ
      </span>
    </footer>
  );
};
