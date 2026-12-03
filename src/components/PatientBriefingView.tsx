import React, { useState, useEffect } from 'react';
import {
  Activity,
  ArrowRight,
  ClipboardList,
  Gauge,
  Heart,
  RotateCcw,
  Thermometer,
  User,
  Wind,
} from 'lucide-react';
import { PublicPatientData } from '../types.js';
import { formatIntakeVitals, VitalSignKey } from '../utils/vitals.js';
import { formatNurseCall } from '../utils/patientCall.js';
import { PatientPortrait } from './PatientPortrait.js';

interface PatientBriefingViewProps {
  patient: PublicPatientData;
  prefersReducedMotion: boolean;
  onEnterExamRoom: () => void;
  onReset: () => void;
}

function getVitalIcon(key: VitalSignKey) {
  switch (key) {
    case 'bloodPressure':
      return <Gauge className="w-3.5 h-3.5 text-slate-500" />;
    case 'temperature':
      return <Thermometer className="w-3.5 h-3.5 text-amber-500" />;
    case 'heartRate':
      return <Heart className="w-3.5 h-3.5 text-rose-500" />;
    case 'respiratoryRate':
      return <Wind className="w-3.5 h-3.5 text-teal-600" />;
    case 'spo2':
      return <Activity className="w-3.5 h-3.5 text-blue-600" />;
  }
}

export const PatientBriefingView: React.FC<PatientBriefingViewProps> = ({
  patient,
  prefersReducedMotion,
  onEnterExamRoom,
  onReset,
}) => {
  // Progressive reveal steps: 1 = portrait + identity, 2 = chief complaint, 3 = intake vitals
  const [revealStep, setRevealStep] = useState<number>(() => (prefersReducedMotion ? 3 : 1));

  useEffect(() => {
    if (prefersReducedMotion) {
      setRevealStep(3);
      return;
    }

    setRevealStep(1);
    const t1 = window.setTimeout(() => setRevealStep(2), 150);
    const t2 = window.setTimeout(() => setRevealStep(3), 300);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [patient.portraitKey, patient.displayName, prefersReducedMotion]);

  const vitals = formatIntakeVitals(patient.vitalSigns);

  const revealClass = (visible: boolean) =>
    prefersReducedMotion
      ? 'opacity-100 translate-y-0'
      : `transition-all duration-300 ease-out ${
          visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
        }`;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-8 flex flex-col items-center justify-center">
      <div className="w-full max-w-3xl bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-8 space-y-6 my-auto">
        {/* Top Heading Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 tracking-tight">
                แฟ้มผู้ป่วยก่อนเข้าห้องตรวจ
              </h2>
              <p className="text-xs text-slate-500">
                ทบทวนข้อมูลแรกรับของผู้ป่วยก่อนเริ่มการสัมภาษณ์ (ตัวจับเวลาจะเริ่มเมื่อเข้าห้องตรวจ)
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-1 rounded-full">
            OPD Intake
          </span>
        </div>

        {/* Repeated Nurse Call Banner (always readable, including after skip or reduced motion) */}
        <div
          data-testid="briefing-nurse-call"
          className="bg-blue-50/70 border border-blue-200/80 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="text-xs font-medium text-blue-700">
            เสียงเรียกคิวจากพยาบาล
          </span>
          <p className="text-sm sm:text-base font-semibold text-slate-900">
            {formatNurseCall(patient.displayName)}
          </p>
        </div>

        {/* Group 1: Portrait + Patient Name, Age, Sex */}
        <div
          data-briefing-group="identity"
          className={`flex flex-col sm:flex-row items-center sm:items-start gap-5 ${revealClass(revealStep >= 1)}`}
        >
          <PatientPortrait
            portraitKey={patient.portraitKey}
            patientName={patient.displayName}
            prefersReducedMotion={prefersReducedMotion}
            variant="briefing"
          />

          <div className="flex-1 w-full space-y-4">
            <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <User className="w-3.5 h-3.5" />
                <span>ข้อมูลผู้ป่วย</span>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xl sm:text-2xl font-bold text-slate-900">
                  {patient.displayName}
                </p>
                <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600">
                  <span className="bg-white border border-slate-200 px-2.5 py-0.5 rounded-lg">
                    อายุ {patient.age} ปี
                  </span>
                  <span className="bg-white border border-slate-200 px-2.5 py-0.5 rounded-lg">
                    เพศ{patient.sex}
                  </span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1 border-t border-slate-200/60">
                <span className="font-semibold text-slate-700">ลักษณะทั่วไป: </span>
                {patient.appearance}
              </p>
            </div>

            {/* Group 2: Chief Complaint */}
            <div
              data-briefing-group="complaint"
              className={`bg-blue-50/70 border border-blue-100 rounded-2xl p-4 ${revealClass(revealStep >= 2)}`}
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 block mb-1">
                อาการสำคัญ (Chief Complaint)
              </span>
              <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                &ldquo;{patient.chiefComplaint}&rdquo;
              </p>
            </div>
          </div>
        </div>

        {/* Group 3: Intake Vital Signs */}
        <div
          data-briefing-group="vitals"
          className={`space-y-3 ${revealClass(revealStep >= 3)}`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-slate-400" />
              <span>สัญญาณชีพแรกรับ (Intake Vital Signs)</span>
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {vitals.map((vital) => (
              <div
                key={vital.key}
                className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-[11px] font-semibold text-slate-500">
                    {vital.labelTh}
                  </span>
                  {getVitalIcon(vital.key)}
                </div>
                <p
                  className={`font-bold text-sm sm:text-base font-mono ${
                    vital.isMeasured ? 'text-slate-900' : 'text-slate-400 text-xs font-sans'
                  }`}
                >
                  {vital.value}
                </p>
                <span className="text-[10px] text-slate-400 mt-0.5 min-h-[14px]">
                  {vital.unit || vital.shortLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions: Always actionable as soon as patient data is loaded */}
        <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
          <button
            id="briefing-reset-btn"
            type="button"
            onClick={onReset}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>กลับหน้าเริ่มต้น</span>
          </button>

          <button
            id="enter-exam-room-btn"
            type="button"
            onClick={onEnterExamRoom}
            className="w-full sm:w-auto min-w-[200px] inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white px-7 py-3 rounded-full text-sm sm:text-base font-semibold shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <span>เข้าห้องตรวจ</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
