import React from 'react';
import {
  CheckCircle2,
  XCircle,
  Award,
  BookOpen,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Stethoscope,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import { EvaluationResult, LearnerSubmission } from '../types.js';

interface EvaluationDashboardProps {
  evaluation: EvaluationResult;
  submission: LearnerSubmission | null;
  onRestart: () => void;
}

export const EvaluationDashboard: React.FC<EvaluationDashboardProps> = ({
  evaluation,
  submission,
  onRestart,
}) => {
  const getScoreBadgeColor = (score: number) => {
    if (score >= 80) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (score >= 50) return 'bg-blue-50 text-blue-700 border-blue-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  const getDiagnosisAssessmentBadge = (assessment: string) => {
    switch (assessment) {
      case 'appropriate':
        return {
          label: 'ตรงประเด็นและถูกต้อง (Appropriate)',
          color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
        };
      case 'partially_appropriate':
        return {
          label: 'ถูกต้องบางส่วน / ครอบคลุมกลุ่มโรค (Partially Appropriate)',
          color: 'bg-amber-100 text-amber-800 border-amber-200',
          icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
        };
      default:
        return {
          label: 'ควรปรับปรุงและพิจารณาประวัติเพิ่มเติม (Needs Improvement)',
          color: 'bg-rose-100 text-rose-800 border-rose-200',
          icon: <XCircle className="w-4 h-4 text-rose-600" />,
        };
    }
  };

  const diagBadge = getDiagnosisAssessmentBadge(evaluation.diagnosisAssessment);

  return (
    <div className="flex-1 p-4 sm:p-8 bg-slate-50 overflow-y-auto">
      <div className="max-w-4xl mx-auto space-y-6 pb-12">
        {/* Top Header Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center space-x-1.5 text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
              <Award className="w-3.5 h-3.5" />
              <span>Simulation Performance Summary</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">
              ผลการประเมินการซักประวัติและวินิจฉัย
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Formative evaluation จากบทสนทนาและการประมวลผลทางคลินิกของคุณ
            </p>
          </div>

          {/* Score Display Card */}
          <div className="flex items-center space-x-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 shrink-0 self-stretch sm:self-auto justify-center">
            <div className="text-center">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">
                History Coverage
              </span>
              <div className="flex items-baseline justify-center space-x-1 mt-0.5">
                <span className="text-3xl sm:text-4xl font-extrabold text-slate-800 font-mono">
                  {evaluation.historyCoverageScore}
                </span>
                <span className="text-slate-400 font-bold text-sm">%</span>
              </div>
            </div>
            <div className="h-10 w-[1px] bg-slate-200" />
            <div className="text-left">
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border inline-block ${getScoreBadgeColor(
                  evaluation.historyCoverageScore
                )}`}
              >
                {evaluation.historyCoverageScore >= 80
                  ? 'ดีเยี่ยม (Proficient)'
                  : evaluation.historyCoverageScore >= 50
                  ? 'ปานกลาง (Developing)'
                  : 'ควรฝึกซ้ำ (Needs Practice)'}
              </span>
            </div>
          </div>
        </div>

        {/* Section 7 & 8: Simulation Diagnosis Reveal & Scientific Explanation */}
        <div className="bg-gradient-to-r from-blue-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center space-x-2 text-blue-300 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span>เฉลยเคสจำลอง (Simulation Truth)</span>
            </div>
            <span className="text-[11px] bg-blue-800/60 text-blue-200 px-2.5 py-0.5 rounded-full border border-blue-700/50">
              Revealed after completion
            </span>
          </div>

          <div className="pt-1">
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              {evaluation.simulationDiagnosis}
            </h3>
          </div>

          <div className="pt-2 border-t border-slate-700/80">
            <h4 className="text-xs font-semibold text-blue-200 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              คำอธิบายทางวิทยาศาสตร์และการแยกโรค (Scientific Explanation)
            </h4>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {evaluation.scientificExplanation}
            </p>
          </div>
        </div>

        {/* Section 4, 5, 6: Learner Submission Feedback */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
            <Stethoscope className="w-4 h-4 text-blue-600" />
            <span>การประเมินการวินิจฉัยและ Clinical Reasoning ของคุณ</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Diagnosis Feedback Card */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  1. การวินิจฉัยที่คุณส่ง
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  "{submission?.diagnosis || '-'}"
                </p>
                <div className="mt-2.5">
                  <span
                    className={`text-[10px] font-semibold px-2 py-1 rounded-lg border inline-flex items-center gap-1 ${diagBadge.color}`}
                  >
                    {diagBadge.icon}
                    <span>{diagBadge.label}</span>
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-600 pt-2 border-t border-slate-200 leading-relaxed">
                {evaluation.diagnosisFeedback}
              </p>
            </div>

            {/* Reasoning Feedback Card */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  2. เหตุผลสนับสนุนของคุณ
                </div>
                <p className="text-xs text-slate-700 italic line-clamp-3">
                  "{submission?.reasoning || '-'}"
                </p>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block mb-1">
                  Feedback ทางคลินิก:
                </span>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {evaluation.reasoningFeedback}
                </p>
              </div>
            </div>

            {/* Next Step Feedback Card */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  3. แผนการขั้นต่อไปของคุณ
                </div>
                <p className="text-xs text-slate-700 italic line-clamp-3">
                  "{submission?.nextStep || '-'}"
                </p>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block mb-1">
                  คำแนะนำการวางแผน:
                </span>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {evaluation.nextStepFeedback}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Covered Topics (Strengths) */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>ประเด็นที่ซักถามได้ครอบคลุม (Covered Topics)</span>
            </h3>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
              {evaluation.coveredTopics.length} หัวข้อ
            </span>
          </div>

          {evaluation.coveredTopics.length === 0 ? (
            <p className="text-xs text-slate-400 italic">ยังไม่พบหัวข้อที่ซักถามได้ครอบคลุมอย่างชัดเจน</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {evaluation.coveredTopics.map((item) => (
                <div
                  key={item.key}
                  className="p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-100 flex items-start space-x-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-slate-800">
                        {item.labelTh}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">
                        +{item.weight}%
                      </span>
                    </div>
                    {item.evidence && (
                      <p className="text-[11px] text-slate-500 italic">
                        "{item.evidence}"
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 3: Missed Topics */}
        {evaluation.missedTopics.length > 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
                <Lightbulb className="w-4 h-4 text-amber-600" />
                <span>ประเด็นสำคัญที่ควรซักเพิ่มเติม (Missed Topics)</span>
              </h3>
              <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-100">
                {evaluation.missedTopics.length} หัวข้อ
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {evaluation.missedTopics.map((item) => (
                <div
                  key={item.key}
                  className="p-3.5 rounded-xl bg-amber-50/40 border border-amber-200/70 flex items-start space-x-2.5"
                >
                  <XCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-slate-800">
                        {item.labelTh}
                      </span>
                      {item.critical && (
                        <span className="text-[9px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.2 rounded">
                          CRITICAL
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {item.reason || 'ควรซักถามเพื่อค้นหาหลักฐานหรือแยกโรค'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Restart Button */}
        <div className="flex justify-center pt-4">
          <button
            id="dashboard-restart-simulation-btn"
            onClick={onRestart}
            className="bg-blue-600 hover:bg-blue-700 active:scale-98 text-white px-8 py-3 rounded-full text-sm font-semibold flex items-center space-x-2 shadow-xs hover:shadow transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>เริ่มสถานการณ์จำลองใหม่ (New Case)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
