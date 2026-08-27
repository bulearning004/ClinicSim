import React, { useState } from 'react';
import { Stethoscope, CheckCircle2, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import { LearnerSubmission } from '../types.js';

interface SubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (submission: LearnerSubmission) => void;
  isEvaluating: boolean;
}

export const SubmissionModal: React.FC<SubmissionModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isEvaluating,
}) => {
  const [diagnosis, setDiagnosis] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagnosis.trim() || !reasoning.trim() || !nextStep.trim()) {
      setError('กรุณากรอกข้อมูลให้ครบถ้วนทั้ง 3 ส่วน');
      return;
    }
    setError(null);
    onSubmit({
      diagnosis: diagnosis.trim(),
      reasoning: reasoning.trim(),
      nextStep: nextStep.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-2xl w-full p-5 sm:p-8 space-y-6 my-auto max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                สรุปผลการวินิจฉัยและ Clinical Reasoning
              </h2>
              <p className="text-xs text-slate-500">
                กรอกข้อวินิจฉัย เหตุผลสนับสนุน และการวางแผนขั้นต่อไปเพื่อรับการประเมิน
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Field 1: Primary Diagnosis */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              1. การวินิจฉัยโรคหลัก (Primary Diagnosis) <span className="text-rose-500">*</span>
            </label>
            <input
              id="submission-diagnosis-input"
              type="text"
              required
              maxLength={300}
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="เช่น Acute Appendicitis, Influenza, COVID-19, Gastritis..."
              className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-blue-100 outline-none transition"
              disabled={isEvaluating}
            />
          </div>

          {/* Field 2: Clinical Reasoning */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              2. เหตุผลทางคลินิกสนับสนุน (Clinical Reasoning) <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="submission-reasoning-input"
              required
              rows={4}
              maxLength={1500}
              value={reasoning}
              onChange={(e) => setReasoning(e.target.value)}
              placeholder="ระบุความเชื่อมโยงของ Onset, Timeline, อาการสำคัญ, อาการร่วม, ประวัติเสี่ยง, หรือ Pertinent Negatives ที่สนับสนุน..."
              className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl p-3 text-sm text-slate-800 focus:ring-2 focus:ring-blue-100 outline-none transition resize-none"
              disabled={isEvaluating}
            />
            <div className="text-right text-[10px] text-slate-400">
              {reasoning.length}/1500
            </div>
          </div>

          {/* Field 3: Proposed Next Step */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              3. การวางแผนขั้นต่อไป (Proposed Next Step) <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="submission-nextstep-input"
              required
              rows={3}
              maxLength={1500}
              value={nextStep}
              onChange={(e) => setNextStep(e.target.value)}
              placeholder="เช่น การตรวจยืนยัน (ATK, Lab, Imaging), การประเมินสัญญาณอันตราย Red Flags, การให้คำแนะนำหรือส่งต่อ..."
              className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl p-3 text-sm text-slate-800 focus:ring-2 focus:ring-blue-100 outline-none transition resize-none"
              disabled={isEvaluating}
            />
            <div className="text-right text-[10px] text-slate-400">
              {nextStep.length}/1500
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isEvaluating}
              className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-sm font-medium flex items-center justify-center space-x-2 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>กลับไปซักประวัติต่อ</span>
            </button>

            <button
              id="submit-and-evaluate-btn"
              type="submit"
              disabled={isEvaluating}
              className="bg-blue-600 hover:bg-blue-700 active:scale-98 text-white px-6 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center space-x-2 transition shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isEvaluating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>กำลังประมวลผลการประเมิน...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>ส่งคำตอบ & ดูผลประเมิน</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
