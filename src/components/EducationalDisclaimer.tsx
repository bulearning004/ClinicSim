import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const EducationalDisclaimer: React.FC = () => {
  return (
    <footer className="py-2.5 px-4 bg-white border-t border-slate-200/80 text-center text-[11px] text-slate-400 flex items-center justify-center space-x-1.5 shrink-0 select-none">
      <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
      <span>
        ClinSim ระบบจำลองสถานการณ์เพื่อการศึกษาทางคลินิกเท่านั้น ไม่ใช่คำแนะนำทางการแพทย์จริง
      </span>
    </footer>
  );
};
