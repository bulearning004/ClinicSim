import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  RotateCcw,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import {
  ChecklistAssessmentItem,
  EvaluationResult,
  LearnerSubmission,
  PublicPatientData,
} from '../types.js';
import { getInterviewPatientPortraitAsset } from '../data/interviewAssets.js';
import { getPatientPortraitAsset } from '../data/patientPortraits.js';

const EVALUATION_ASSETS = {
  paperStack: '/assets/evaluation/evaluation-folder-paper-stack.png',
  folderFrame: '/assets/evaluation/evaluation-folder-frame.png',
  clipboardClip: '/assets/submission/gold-clipboard-clip.png',
} as const;

interface EvaluationDashboardProps {
  evaluation: EvaluationResult;
  submission: LearnerSubmission | null;
  patient?: PublicPatientData | null;
  onRestart: () => void;
}

function getCoverageStatus(score: number) {
  if (score >= 80) {
    return {
      label: 'ดีเยี่ยม (Proficient)',
      className: 'bg-[#E3F4EC] text-[#115D43] border-[#9BD3BA]',
    };
  }
  if (score >= 50) {
    return {
      label: 'ปานกลาง (Developing)',
      className: 'bg-[#FFF5DC] text-[#7D5008] border-[#E4C275]',
    };
  }
  return {
    label: 'ควรฝึกซ้ำ (Needs Practice)',
    className: 'bg-[#FCEBE6] text-[#8F2B1D] border-[#DF9F92]',
  };
}

function getDiagnosisAssessmentBadge(
  assessment: EvaluationResult['diagnosisAssessment']
) {
  switch (assessment) {
    case 'appropriate':
      return {
        label: 'ตรงประเด็นและถูกต้อง (Appropriate)',
        color: 'bg-[#E3F4EC] text-[#115D43] border-[#9BD3BA]',
        icon: <CheckCircle2 className="w-4 h-4 text-[#167957] shrink-0" aria-hidden="true" />,
      };
    case 'partially_appropriate':
      return {
        label: 'ถูกต้องบางส่วน / ครอบคลุมกลุ่มโรค (Partially Appropriate)',
        color: 'bg-[#FFF4D6] text-[#7A4D06] border-[#E4C06E]',
        icon: <AlertTriangle className="w-4 h-4 text-[#B7750D] shrink-0" aria-hidden="true" />,
      };
    default:
      return {
        label: 'ควรปรับปรุงและพิจารณาประวัติเพิ่มเติม (Needs Improvement)',
        color: 'bg-[#FCEBE6] text-[#8E291C] border-[#DF9D8F]',
        icon: <XCircle className="w-4 h-4 text-[#B93929] shrink-0" aria-hidden="true" />,
      };
  }
}

interface ExpandableChecklistRowProps {
  item: ChecklistAssessmentItem;
  variant: 'missed' | 'covered';
  isExpanded: boolean;
  onToggle: () => void;
}

const ExpandableChecklistRow: React.FC<ExpandableChecklistRowProps> = ({
  item,
  variant,
  isExpanded,
  onToggle,
}) => {
  const panelId = `checklist-panel-${variant}-${item.key}`;
  const isMissed = variant === 'missed';

  return (
    <div
      className={`rounded-xl border transition-colors ${
        isMissed
          ? 'bg-[#FFFBF2] border-[#DFC697]'
          : 'bg-[#FBFDF9] border-[#BBD3C5]'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={panelId}
        className="w-full text-left px-3.5 py-3 flex items-start justify-between gap-3 rounded-xl cursor-pointer hover:bg-[#F5E8CE]/45 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0D5B61] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FBF2E0] transition"
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          {isMissed ? (
            <Lightbulb
              className="w-4 h-4 text-[#B86E10] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="w-4 h-4 text-[#167957] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}

          <div className="min-w-0 flex-1 space-y-0.5">
            <span className="block text-[13px] sm:text-sm font-semibold text-[#241B11] leading-snug break-words">
              {item.labelTh}
            </span>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#6D5A40] tabular-nums">
              <span>{isMissed ? `น้ำหนัก ${item.weight}%` : `+${item.weight}%`}</span>
              {isMissed && item.critical && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-[#A13021]">ประเด็นสำคัญเร่งด่วน</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="text-[#0E565C] font-medium">
                {isExpanded
                  ? 'ซ่อนรายละเอียด'
                  : isMissed
                    ? 'ดูแนวทางควรถามเพิ่ม'
                    : 'ดูหลักฐานคำถาม'}
              </span>
            </div>
          </div>
        </div>

        <ChevronDown
          className={`w-4 h-4 text-[#735E41] shrink-0 mt-1 transition-transform duration-200 ${
            isExpanded ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isExpanded && (
        <div
          id={panelId}
          className={`px-3.5 pb-3.5 pt-2 mx-3 mb-2 rounded-lg text-xs sm:text-[13px] leading-relaxed break-words whitespace-pre-wrap border-t ${
            isMissed
              ? 'bg-[#FDF4E2]/80 border-[#E5CFA4] text-[#4C381D]'
              : 'bg-[#EEF7F2]/85 border-[#C7DED0] text-[#1D4435]'
          }`}
        >
          {isMissed ? (
            <p>
              <span className="font-bold text-[#8E530A]">แนวทางซักถามเพิ่มเติม: </span>
              {item.reason || 'ควรซักถามเพิ่มเติมเพื่อเก็บข้อมูลและแยกโรคให้ชัดเจนขึ้น'}
            </p>
          ) : (
            <p>
              <span className="font-bold text-[#146549]">หลักฐานคำถามที่ผู้เรียนซัก: </span>
              <span className="italic">
                "{item.evidence || 'ซักถามได้ตรงประเด็น'}"
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export const EvaluationDashboard: React.FC<EvaluationDashboardProps> = ({
  evaluation,
  submission,
  patient = null,
  onRestart,
}) => {
  const [portraitSrcIndex, setPortraitSrcIndex] = useState(0);
  const [stackFailed, setStackFailed] = useState(false);
  const [clipFailed, setClipFailed] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

  const portraitCandidates = [
    getInterviewPatientPortraitAsset(patient?.portraitKey)?.staticSrc,
    getPatientPortraitAsset(patient?.portraitKey)?.staticSrc,
  ].filter((src): src is string => Boolean(src));

  const activePortraitSrc = portraitCandidates[portraitSrcIndex] ?? null;

  useEffect(() => {
    setPortraitSrcIndex(0);
  }, [patient?.portraitKey]);

  const toggleRow = (rowKey: string) => {
    setExpandedKeys((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }));
  };

  const allExpandableKeys = [
    ...evaluation.missedTopics.map((item) => `missed:${item.key}`),
    ...evaluation.coveredTopics.map((item) => `covered:${item.key}`),
  ];

  const areAllExpanded =
    allExpandableKeys.length > 0 &&
    allExpandableKeys.every((key) => Boolean(expandedKeys[key]));

  const handleToggleAllRows = () => {
    if (areAllExpanded) {
      setExpandedKeys({});
    } else {
      const next: Record<string, boolean> = {};
      for (const key of allExpandableKeys) {
        next[key] = true;
      }
      setExpandedKeys(next);
    }
  };

  const coverageStatus = getCoverageStatus(evaluation.historyCoverageScore);
  const diagBadge = getDiagnosisAssessmentBadge(evaluation.diagnosisAssessment);

  const patientMetaText = patient
    ? `${patient.displayName} · อายุ ${patient.age} ปี`
    : 'ผู้ป่วยจำลองประจำเคสนี้';

  return (
    <div
      data-testid="evaluation-dashboard"
      className="flex-1 w-full overflow-y-auto overflow-x-hidden select-text"
    >
      <div className="w-full max-w-[1220px] mx-auto px-3 pt-10 pb-10 sm:px-6 md:px-14 md:pt-14 md:pb-14">
        {/* Folder Stage: Back-to-Front Layering (Paper Stack -> Gold Outline -> Gold Clip -> Live HTML) */}
        <article
          aria-labelledby="evaluation-folder-title"
          className="relative w-full max-w-[1060px] mx-auto"
        >
          {/* Layer 1: Cream Paper Stack with Teal Tabs (Desktop/Tablet decorative underlay aligned to visible edges) */}
          {!stackFailed && (
            <img
              src={EVALUATION_ASSETS.paperStack}
              alt=""
              aria-hidden="true"
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => setStackFailed(true)}
              style={{
                left: '-6.83%',
                width: '113.66%',
                top: '-13.44%',
                height: '127.02%',
              }}
              className="hidden md:block pointer-events-none select-none absolute max-w-none z-0 drop-shadow-[0_24px_48px_rgba(2,18,22,0.52)]"
            />
          )}

          {/* Main Folder Surface (Content Determines Height; Cream Surface & Layered CSS Fallback on Narrow Screens) */}
          <div
            className={`relative z-10 rounded-[20px] border-[4px] border-[#D6B874] md:border-transparent px-4 pt-11 pb-6 sm:px-7 sm:pt-13 sm:pb-8 md:px-9 md:pt-14 md:pb-9 ${
              stackFailed
                ? 'bg-[#FBF0DA] shadow-[0_6px_0_-2px_#E6CFA2,0_12px_0_-4px_#D4B57E,0_22px_48px_rgba(2,18,22,0.5)]'
                : 'bg-[#FBF0DA] md:bg-transparent shadow-[0_6px_0_-2px_#E6CFA2,0_12px_0_-4px_#D4B57E,0_20px_42px_rgba(2,18,22,0.46)] md:shadow-none'
            }`}
          >
            {/* Layer 2: 9-Sliced Gold Folder Frame Overlay (Preserves Ornate Brass Corners at Any Height) */}
            <div
              aria-hidden="true"
              data-testid="evaluation-folder-frame"
              className="evaluation-folder-frame-overlay hidden md:block pointer-events-none select-none absolute -inset-[38px] z-20"
            />

            {/* Layer 3: Gold Clipboard Clip Centered on Top Edge */}
            {!clipFailed && (
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute left-1/2 -translate-x-1/2 -top-[34px] sm:-top-[42px] md:-top-[46px] z-30 w-[144px] sm:w-[178px] md:w-[196px]"
              >
                <img
                  src={EVALUATION_ASSETS.clipboardClip}
                  alt=""
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={() => setClipFailed(true)}
                  className="w-full h-auto block drop-shadow-[0_7px_9px_rgba(34,20,5,0.36)]"
                />
              </div>
            )}

            {/* Layer 4: Live HTML Content */}
            <div className="relative z-20 space-y-5 sm:space-y-6">
              {/* Top Header Row: Patient Portrait + แฟ้มทบทวนเคส | Compact History Coverage Card */}
              <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#D5BC8C]/85">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div className="relative w-14 h-14 sm:w-[68px] sm:h-[68px] rounded-full overflow-hidden shrink-0 border-[2.5px] border-[#C9A357] bg-[#EFE3CA] shadow-[0_3px_10px_rgba(64,44,14,0.18)] flex items-center justify-center">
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

                  <div className="min-w-0 space-y-0.5">
                    <h1
                      id="evaluation-folder-title"
                      className="text-xl sm:text-2xl md:text-[26px] font-bold text-[#143B40] tracking-tight leading-tight"
                    >
                      แฟ้มทบทวนเคส
                    </h1>
                    <p className="text-sm sm:text-[15px] font-medium text-[#5A462B] break-words">
                      {patientMetaText}
                    </p>
                  </div>
                </div>

                {/* Compact History-Taking Coverage Card (Distinct from Diagnosis Assessment) */}
                <section
                  aria-label="ความครอบคลุมการซักประวัติ"
                  className="bg-[#FFFDF7]/92 border border-[#D4BA88] rounded-2xl px-4 py-3 sm:px-5 shadow-[0_4px_12px_rgba(74,52,18,0.08)] flex items-center justify-between md:justify-end gap-4 shrink-0"
                >
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-[#184449]">
                      ความครอบคลุมการซักประวัติ
                    </p>
                    <p className="text-[11px] text-[#715D42]">
                      คำนวณจากน้ำหนักหัวข้อที่ซักถามจริง
                    </p>
                    <span
                      className={`inline-block mt-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${coverageStatus.className}`}
                    >
                      {coverageStatus.label}
                    </span>
                  </div>

                  <div className="pl-3 border-l border-[#E2CCA0] text-right tabular-nums">
                    <div className="flex items-baseline justify-end gap-0.5">
                      <span
                        data-testid="history-coverage-score"
                        className="text-3xl sm:text-4xl font-extrabold text-[#123D42] font-mono leading-none"
                      >
                        {evaluation.historyCoverageScore}
                      </span>
                      <span className="text-sm font-bold text-[#6E5B40]">%</span>
                    </div>
                  </div>
                </section>
              </header>

              {/* Full-Width Dark Teal Case Reveal Band: เฉลยเคสจำลอง + Scientific Explanation */}
              <section
                aria-labelledby="case-reveal-heading"
                data-testid="case-reveal-band"
                className="rounded-2xl bg-gradient-to-r from-[#09474D] via-[#0B555B] to-[#083D43] text-[#FAF5E8] border border-[#D4B46A]/55 px-4 py-4 sm:px-6 sm:py-5 shadow-[0_8px_22px_rgba(4,34,38,0.22)] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#F5D688]">
                    <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <h2
                      id="case-reveal-heading"
                      className="text-xs sm:text-sm font-bold tracking-wide"
                    >
                      เฉลยเคสจำลอง
                    </h2>
                  </div>
                  <span className="text-[11px] text-[#C8E4DF]">
                    เปิดเผยหลังส่งการประเมินเสร็จสมบูรณ์
                  </span>
                </div>

                <p
                  data-testid="simulation-diagnosis-reveal"
                  className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug break-words"
                >
                  {evaluation.simulationDiagnosis}
                </p>

                <div className="pt-3 border-t border-[#89C2BA]/25 space-y-1.5">
                  <h3 className="text-xs sm:text-[13px] font-semibold text-[#F2D896] flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>คำอธิบายทางวิทยาศาสตร์และการแยกโรค</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-[#E5F2EE] leading-relaxed break-words whitespace-pre-wrap">
                    {evaluation.scientificExplanation}
                  </p>
                </div>
              </section>

              {/* Two-Column Content Body (Stacks Cleanly on Mobile) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
                {/* Left Column: คำตอบของคุณและข้อเสนอแนะ */}
                <section
                  aria-labelledby="learner-answers-heading"
                  className="lg:col-span-6 bg-[#FFFDF8]/88 border border-[#D8C194] rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_4px_14px_rgba(74,52,18,0.06)]"
                >
                  <div className="space-y-0.5 pb-3 border-b border-[#E3CFA8]">
                    <h2
                      id="learner-answers-heading"
                      className="text-base sm:text-lg font-bold text-[#153D42]"
                    >
                      คำตอบของคุณและข้อเสนอแนะ
                    </h2>
                    <p className="text-xs text-[#6F5C42]">
                      ข้อเสนอแนะเชิงคุณภาพแยกจากคะแนนความครอบคลุมการซักประวัติ
                    </p>
                  </div>

                  {/* 1. การวินิจฉัยหลัก */}
                  <div className="space-y-2.5 pb-4 border-b border-[#E8D8B8]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#2A2014]">
                        1. การวินิจฉัยหลัก
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${diagBadge.color}`}
                      >
                        {diagBadge.icon}
                        <span>{diagBadge.label}</span>
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#F8EFE0]/90 border border-[#E2CDA6] px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold text-[#7A6447] mb-0.5">
                        คำตอบที่คุณส่ง
                      </p>
                      <p className="text-sm font-semibold text-[#231A10] leading-relaxed break-words whitespace-pre-wrap">
                        {submission?.diagnosis || '-'}
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-[11px] font-bold text-[#0F555B]">
                        ข้อเสนอแนะด้านการวินิจฉัย
                      </p>
                      <p className="text-xs sm:text-[13px] text-[#3B2E1E] leading-relaxed break-words whitespace-pre-wrap">
                        {evaluation.diagnosisFeedback}
                      </p>
                    </div>
                  </div>

                  {/* 2. เหตุผลทางคลินิก */}
                  <div className="space-y-2.5 pb-4 border-b border-[#E8D8B8]">
                    <h3 className="text-sm font-bold text-[#2A2014]">
                      2. เหตุผลทางคลินิก
                    </h3>

                    <div className="rounded-xl bg-[#F8EFE0]/90 border border-[#E2CDA6] px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold text-[#7A6447] mb-0.5">
                        คำตอบที่คุณส่ง
                      </p>
                      <p className="text-xs sm:text-[13px] text-[#2F2417] leading-relaxed break-words whitespace-pre-wrap">
                        {submission?.reasoning || '-'}
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-[11px] font-bold text-[#0F555B]">
                        ข้อเสนอแนะด้านเหตุผลทางคลินิก
                      </p>
                      <p className="text-xs sm:text-[13px] text-[#3B2E1E] leading-relaxed break-words whitespace-pre-wrap">
                        {evaluation.reasoningFeedback}
                      </p>
                    </div>
                  </div>

                  {/* 3. แผนขั้นต่อไป */}
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-bold text-[#2A2014]">
                      3. แผนขั้นต่อไป
                    </h3>

                    <div className="rounded-xl bg-[#F8EFE0]/90 border border-[#E2CDA6] px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold text-[#7A6447] mb-0.5">
                        คำตอบที่คุณส่ง
                      </p>
                      <p className="text-xs sm:text-[13px] text-[#2F2417] leading-relaxed break-words whitespace-pre-wrap">
                        {submission?.nextStep || '-'}
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-[11px] font-bold text-[#0F555B]">
                        ข้อเสนอแนะด้านแผนการดูแลขั้นต่อไป
                      </p>
                      <p className="text-xs sm:text-[13px] text-[#3B2E1E] leading-relaxed break-words whitespace-pre-wrap">
                        {evaluation.nextStepFeedback}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Right Column: Expandable Missed & Covered History-Taking Lists */}
                <div className="lg:col-span-6 space-y-5">
                  {/* Expand / Collapse All Control */}
                  {allExpandableKeys.length > 0 && (
                    <div className="flex items-center justify-end -mb-2">
                      <button
                        type="button"
                        onClick={handleToggleAllRows}
                        className="text-xs font-semibold text-[#0D565C] hover:text-[#083B40] underline underline-offset-4 px-2 py-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5B61] cursor-pointer transition"
                      >
                        {areAllExpanded ? 'ย่อรายละเอียดทั้งหมด' : 'ขยายดูหลักฐานและแนวทางทั้งหมด'}
                      </button>
                    </div>
                  )}

                  {/* Missed Topics: ประเด็นสำคัญที่ควรถามเพิ่ม */}
                  <section
                    aria-labelledby="missed-topics-heading"
                    className="bg-[#FFFDF8]/88 border border-[#D8C194] rounded-2xl p-4 sm:p-5 space-y-3 shadow-[0_4px_14px_rgba(74,52,18,0.06)]"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E3CFA8]">
                      <h2
                        id="missed-topics-heading"
                        className="text-base font-bold text-[#7F4A08] flex items-center gap-2"
                      >
                        <Lightbulb className="w-4 h-4 shrink-0 text-[#B86E10]" aria-hidden="true" />
                        <span>ประเด็นสำคัญที่ควรถามเพิ่ม</span>
                      </h2>
                      <span className="text-xs font-semibold text-[#7A5011] tabular-nums shrink-0">
                        {evaluation.missedTopics.length} หัวข้อ
                      </span>
                    </div>

                    {evaluation.missedTopics.length === 0 ? (
                      <p className="text-xs sm:text-[13px] text-[#285A45] bg-[#EEF7F2] border border-[#C2DEC9] rounded-xl px-3.5 py-3 leading-relaxed">
                        ยอดเยี่ยม คุณซักถามประเด็นสำคัญได้ครอบคลุมทุกหัวข้อตามเกณฑ์ของเคสนี้แล้ว
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {evaluation.missedTopics.map((item) => {
                          const rowKey = `missed:${item.key}`;
                          return (
                            <ExpandableChecklistRow
                              key={item.key}
                              item={item}
                              variant="missed"
                              isExpanded={Boolean(expandedKeys[rowKey])}
                              onToggle={() => toggleRow(rowKey)}
                            />
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Covered Topics: ประเด็นที่ถามครอบคลุมแล้ว */}
                  <section
                    aria-labelledby="covered-topics-heading"
                    className="bg-[#FFFDF8]/88 border border-[#D8C194] rounded-2xl p-4 sm:p-5 space-y-3 shadow-[0_4px_14px_rgba(74,52,18,0.06)]"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E3CFA8]">
                      <h2
                        id="covered-topics-heading"
                        className="text-base font-bold text-[#145D43] flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-[#167957]" aria-hidden="true" />
                        <span>ประเด็นที่ถามครอบคลุมแล้ว</span>
                      </h2>
                      <span className="text-xs font-semibold text-[#186047] tabular-nums shrink-0">
                        {evaluation.coveredTopics.length} หัวข้อ
                      </span>
                    </div>

                    {evaluation.coveredTopics.length === 0 ? (
                      <p className="text-xs sm:text-[13px] text-[#6B563B] bg-[#F8EFE0] border border-[#DFC9A1] rounded-xl px-3.5 py-3 leading-relaxed">
                        ยังไม่พบหัวข้อที่ซักถามครอบคลุมจากบทสนทนา ลองกดดูแนวทางคำถามด้านบนเพื่อฝึกซักประวัติเพิ่มเติมในเคสถัดไป
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {evaluation.coveredTopics.map((item) => {
                          const rowKey = `covered:${item.key}`;
                          return (
                            <ExpandableChecklistRow
                              key={item.key}
                              item={item}
                              variant="covered"
                              isExpanded={Boolean(expandedKeys[rowKey])}
                              onToggle={() => toggleRow(rowKey)}
                            />
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>
              </div>

              {/* Bottom Action: Raised Gold เริ่มเคสใหม่ Button */}
              <div className="flex justify-center pt-3 border-t border-[#D5BC8C]/75">
                <button
                  id="dashboard-restart-simulation-btn"
                  type="button"
                  onClick={onRestart}
                  className="w-full sm:w-auto min-h-[48px] px-9 py-3 rounded-full bg-gradient-to-b from-[#F9D87A] via-[#ECB342] to-[#D69422] hover:from-[#FCE08E] hover:via-[#F2BD4F] hover:to-[#DF9D2A] active:translate-y-[1px] text-[#2B1904] border border-[#B87A16] shadow-[inset_0_1px_0_rgba(255,251,235,0.88),0_3px_0_#9B6510,0_10px_22px_rgba(116,74,10,0.3)] text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0D5B61] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF0DA]"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>เริ่มเคสใหม่</span>
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
