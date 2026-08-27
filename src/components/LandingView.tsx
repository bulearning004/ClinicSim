import React from 'react';
import { Activity, Stethoscope, MessageSquare, ClipboardCheck, ArrowRight, ShieldAlert, Sparkles } from 'lucide-react';

interface LandingViewProps {
  onStart: () => void;
  isLoading: boolean;
}

export const LandingView: React.FC<LandingViewProps> = ({ onStart, isLoading }) => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 bg-slate-50 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8 my-auto">
        {/* Header Hero Section */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center space-x-2 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Clinical Simulation Platform</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
            History Taking & Diagnostic Reasoning
          </h1>
          <p className="text-sm sm:text-base text-slate-500 max-w-xl mx-auto leading-relaxed">
            ฝึกฝนทักษะการซักประวัติ รวบรวมอาการสำคัญ ค้นหา Red Flags และประมวลผลการวินิจฉัยโรคผ่านสถานการณ์จำลองผู้ป่วยแบบโต้ตอบ
          </p>
        </div>

        {/* 3 Value Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl flex flex-col space-y-2">
            <div className="w-9 h-9 bg-blue-100/70 text-blue-700 rounded-xl flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-slate-800">1. การซักประวัติโต้ตอบ</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              สัมภาษณ์และถามอาการกับผู้ป่วยจำลอง AI เป็นภาษาพูดธรรมชาติได้สูงสุด 30 คำถาม
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl flex flex-col space-y-2">
            <div className="w-9 h-9 bg-indigo-100/70 text-indigo-700 rounded-xl flex items-center justify-center shrink-0">
              <Stethoscope className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-slate-800">2. การตั้งสมมติฐานโรค</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              สรุป Primary Diagnosis, Clinical Reasoning และวางแผน Proposed Next Step
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl flex flex-col space-y-2">
            <div className="w-9 h-9 bg-emerald-100/70 text-emerald-700 rounded-xl flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-slate-800">3. การประเมิน & เฉลย</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              รับคะแนน History Coverage (0-100%), หัวข้อที่พลาด, เฉลยเคส และคำอธิบายทางวิทยาศาสตร์
            </p>
          </div>
        </div>

        {/* Start Simulation Action */}
        <div className="flex flex-col items-center space-y-4 pt-4 border-t border-slate-100">
          <button
            id="start-simulation-btn"
            onClick={onStart}
            disabled={isLoading}
            className="w-full sm:w-auto min-w-[240px] bg-blue-600 hover:bg-blue-700 active:scale-98 transition-all text-white px-8 py-3.5 rounded-full font-semibold text-sm sm:text-base shadow-sm hover:shadow flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <span>กำลังเตรียมเคสจำลอง...</span>
            ) : (
              <>
                <span>เริ่มสถานการณ์จำลอง</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
          <p className="text-xs text-slate-400 text-center">
            ระบบจะสุ่มเคสจำลอง 1 ใน 5 รูปแบบ (การวินิจฉัยจะถูกซ่อนไว้จนกว่าจะจบเคส)
          </p>
        </div>

        {/* Educational Disclaimer */}
        <div className="bg-amber-50/60 border border-amber-200/70 rounded-2xl p-4 flex items-start space-x-3 text-xs text-amber-900 leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block mb-0.5">ข้อกำหนดการใช้งานเพื่อการศึกษา (Educational Disclaimer):</span>
            ระบบนี้จัดทำขึ้นสำหรับฝึกทักษะการเรียนรู้ในระดับการศึกษาเท่านั้น ไม่ใช่เครื่องมือวินิจฉัยทางการแพทย์จริง และห้ามป้อนข้อมูลส่วนบุคคลหรือเวชระเบียนของผู้ป่วยจริงเข้าสู่ระบบ
          </div>
        </div>
      </div>
    </div>
  );
};
