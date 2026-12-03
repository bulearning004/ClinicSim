import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Stethoscope } from 'lucide-react';
import { PublicPatientData } from '../types.js';
import { formatIntakeVitals } from '../utils/vitals.js';
import { PatientPortrait } from './PatientPortrait.js';
import {
  INTERVIEW_ASSETS,
  PATIENT_FRAME_ASPECT_RATIO,
  PATIENT_FRAME_MEDIA_INSET,
} from '../data/interviewAssets.js';

interface PatientProfileAsideProps {
  patient: PublicPatientData;
  isAwaitingReply?: boolean;
  isMotionActive?: boolean;
  motionSessionKey?: string | null;
  prefersReducedMotion?: boolean;
}

interface FramedPortraitProps {
  portraitKey: string;
  displayName: string;
  isMotionActive: boolean;
  motionSessionKey?: string | null;
  isAwaitingReply: boolean;
  prefersReducedMotion: boolean;
  frameFailed: boolean;
  onFrameError: () => void;
  className?: string;
}

const FramedPatientPortrait: React.FC<FramedPortraitProps> = ({
  portraitKey,
  displayName,
  isMotionActive,
  motionSessionKey = null,
  isAwaitingReply,
  prefersReducedMotion,
  frameFailed,
  onFrameError,
  className = '',
}) => {
  return (
    <div
      data-testid="framed-patient-portrait"
      className={`relative select-none ${className}`}
      style={{ aspectRatio: PATIENT_FRAME_ASPECT_RATIO }}
    >
      {/* Layer 1: Patient static image or motion clip strictly inside the frame's 4:3 inner opening */}
      <div
        data-testid="framed-patient-media-slot"
        className={`absolute z-0 overflow-hidden bg-[#0a3c48] ${
          frameFailed ? 'inset-1 rounded-2xl border-4 border-[#ECC982] shadow-lg' : ''
        }`}
        style={
          frameFailed
            ? undefined
            : {
                left: PATIENT_FRAME_MEDIA_INSET.left,
                right: PATIENT_FRAME_MEDIA_INSET.right,
                top: PATIENT_FRAME_MEDIA_INSET.top,
                bottom: PATIENT_FRAME_MEDIA_INSET.bottom,
                borderRadius: PATIENT_FRAME_MEDIA_INSET.borderRadius,
              }
        }
      >
        <PatientPortrait
          portraitKey={portraitKey}
          patientName={displayName}
          isMotionActive={isMotionActive}
          motionSessionKey={motionSessionKey}
          isAwaitingReply={isAwaitingReply}
          prefersReducedMotion={prefersReducedMotion}
          variant="framed"
          mediaSet="interview"
        />
      </div>

      {/* Layer 2: Transparent ivory-gold frame overlay */}
      {!frameFailed && (
        <img
          src={INTERVIEW_ASSETS.patientFrame}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={onFrameError}
          className="absolute inset-0 z-10 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_10px_22px_rgba(2,18,24,0.45)]"
        />
      )}
    </div>
  );
};

export const PatientProfileAside: React.FC<PatientProfileAsideProps> = ({
  patient,
  isAwaitingReply = false,
  isMotionActive = false,
  motionSessionKey = null,
  prefersReducedMotion = false,
}) => {
  const [mobileScreeningOpen, setMobileScreeningOpen] = useState(true);
  const [frameFailed, setFrameFailed] = useState(false);
  const [panelFailed, setPanelFailed] = useState(false);
  const [nurseIconFailed, setNurseIconFailed] = useState(false);

  const vitals = formatIntakeVitals(patient.vitalSigns);

  return (
    <>
      {/* Mobile Compact Stacked Patient Info & Screening Bar */}
      <div
        data-testid="mobile-patient-screening"
        className="lg:hidden shrink-0 flex flex-col gap-1.5"
      >
        <div className="flex items-center gap-2.5 bg-[#052932]/78 backdrop-blur-xs border border-[#EBC980]/30 rounded-2xl px-2.5 py-1.5">
          <FramedPatientPortrait
            portraitKey={patient.portraitKey}
            displayName={patient.displayName}
            isMotionActive={isMotionActive}
            motionSessionKey={motionSessionKey}
            isAwaitingReply={isAwaitingReply}
            prefersReducedMotion={prefersReducedMotion}
            frameFailed={frameFailed}
            onFrameError={() => setFrameFailed(true)}
            className="w-[64px] sm:w-[82px] shrink-0"
          />

          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h2 className="font-bold text-[#FFF6DC] text-sm sm:text-base leading-tight truncate">
                {patient.displayName}
              </h2>
              <span className="text-xs text-[#CFE8E2] shrink-0 tabular-nums">
                อายุ {patient.age} ปี
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-[#FFE5A3]/90 truncate mt-0.5">
              &ldquo;{patient.chiefComplaint}&rdquo;
            </p>
            {isAwaitingReply && (
              <p className="text-[11px] text-[#A8E6DC] font-medium">
                กำลังตอบ…
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileScreeningOpen((prev) => !prev)}
            aria-expanded={mobileScreeningOpen}
            aria-label="สลับการแสดงผลคัดกรองจากพยาบาล"
            className="inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1 rounded-xl bg-[#FCE7BE] text-[#351F0B] border border-[#E6B86A] text-xs font-bold shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF3A1]"
          >
            <span>คัดกรอง</span>
            {mobileScreeningOpen ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileScreeningOpen && (
          <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#FCE9C3] to-[#FFF2D9] border-2 border-[#E3B76B] px-2.5 py-1.5 shadow-[0_6px_16px_rgba(2,18,24,0.35)]">
            <div className="flex items-center gap-1.5 mb-1 pb-1 border-b border-[#E2C294]">
              {!nurseIconFailed ? (
                <img
                  src={INTERVIEW_ASSETS.nurseIcon}
                  alt="พยาบาลคัดกรอง"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => setNurseIconFailed(true)}
                  className="w-7 h-7 shrink-0 object-contain"
                />
              ) : (
                <span className="w-6 h-6 rounded-full bg-[#E5B869]/30 text-[#5C3712] flex items-center justify-center shrink-0">
                  <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              )}
              <h3 className="text-xs sm:text-sm font-bold text-[#3A220D]">
                ผลคัดกรองจากพยาบาล
              </h3>
            </div>

            <dl className="grid grid-cols-3 sm:grid-cols-5 gap-x-2 gap-y-1 text-xs">
              {vitals.map((vital) => (
                <div key={vital.key} className="min-w-0">
                  <dt className="text-[10px] font-semibold text-[#7A532B] leading-none">
                    {vital.shortLabel}
                  </dt>
                  <dd
                    className={`leading-tight truncate mt-0.5 ${
                      vital.isMeasured
                        ? 'font-bold text-[#251407] tabular-nums text-[11px] sm:text-xs'
                        : 'text-[10px] font-medium text-[#8B6A49]'
                    }`}
                  >
                    {vital.value}
                    {vital.unit ? (
                      <span className="text-[9px] sm:text-[10px] font-medium text-[#6C4927] ml-0.5">
                        {vital.unit}
                      </span>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {/* Desktop Left Column (~1/3 width): Framed Patient Portrait + Screening Panel */}
      <aside
        data-testid="desktop-patient-column"
        aria-label="ข้อมูลผู้ป่วยและผลคัดกรองจากพยาบาล"
        className="hidden lg:flex lg:w-[34%] xl:w-[33%] lg:min-w-[315px] lg:max-w-[455px] flex-col justify-between gap-3 xl:gap-4 shrink-0 min-h-0 overflow-y-auto no-scrollbar"
      >
        {/* Top Block: Gold-Framed Patient Portrait + Name & Age */}
        <div className="flex flex-col items-center text-center shrink-0">
          <FramedPatientPortrait
            portraitKey={patient.portraitKey}
            displayName={patient.displayName}
            isMotionActive={isMotionActive}
            motionSessionKey={motionSessionKey}
            isAwaitingReply={isAwaitingReply}
            prefersReducedMotion={prefersReducedMotion}
            frameFailed={frameFailed}
            onFrameError={() => setFrameFailed(true)}
            className="w-full max-w-[390px]"
          />

          <div className="mt-1.5 px-2 space-y-0.5 max-w-[380px]">
            <h2
              data-testid="patient-display-name"
              className="text-lg xl:text-2xl font-bold text-[#FFF7DE] tracking-tight leading-tight drop-shadow-[0_2px_6px_rgba(2,18,24,0.45)]"
            >
              {patient.displayName}
            </h2>
            <p
              data-testid="patient-age-meta"
              className="text-xs xl:text-sm font-medium text-[#CFEAE4] tabular-nums"
            >
              อายุ {patient.age} ปี · {patient.sex}
            </p>
            <p className="text-xs text-[#FFE5A3]/90 leading-snug line-clamp-2 pt-0.5">
              &ldquo;{patient.chiefComplaint}&rdquo;
            </p>
          </div>
        </div>

        {/* Bottom Block: Screening Panel Image Behind Live Nurse Screening Vitals */}
        <div
          data-testid="screening-panel-card"
          className={`relative w-full shrink-0 ${
            panelFailed
              ? 'rounded-2xl bg-gradient-to-b from-[#FCE9C3] to-[#FFF2D9] border-4 border-[#E5B869] shadow-xl p-5'
              : ''
          }`}
        >
          {!panelFailed && (
            <img
              src={INTERVIEW_ASSETS.screeningPanel}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setPanelFailed(true)}
              className="absolute inset-0 z-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_12px_24px_rgba(2,18,24,0.42)]"
            />
          )}

          <div
            className={`relative z-10 ${
              panelFailed ? '' : 'px-[8.5%] pt-[7.5%] pb-[10.5%]'
            }`}
          >
            {/* Header Row with Circular Nurse Icon */}
            <div className="flex items-center gap-2.5 pb-2 mb-2.5 border-b border-[#DFBE8F]">
              {!nurseIconFailed ? (
                <img
                  src={INTERVIEW_ASSETS.nurseIcon}
                  alt="พยาบาลคัดกรอง"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => setNurseIconFailed(true)}
                  className="w-12 h-12 xl:w-14 xl:h-14 -my-2 -ml-1 shrink-0 object-contain drop-shadow-[0_3px_6px_rgba(58,34,13,0.2)]"
                />
              ) : (
                <span className="w-10 h-10 rounded-full bg-[#E6B86A]/35 text-[#4B2B0D] flex items-center justify-center shrink-0">
                  <Stethoscope className="w-5 h-5" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0">
                <h3 className="text-sm xl:text-base font-bold text-[#3A210B] leading-tight">
                  ผลคัดกรองจากพยาบาล
                </h3>
                <p className="text-[11px] text-[#7A532B] leading-tight mt-0.5">
                  สัญญาณชีพแรกรับ
                </p>
              </div>
            </div>

            {/* 5 Live Vital Signs with Units and Missing-Value Display */}
            <dl
              data-testid="screening-vitals-list"
              className="grid grid-cols-2 gap-x-3 gap-y-2"
            >
              {vitals.map((vital) => (
                <div
                  key={vital.key}
                  className={`flex flex-col min-w-0 ${
                    vital.key === 'respiratoryRate'
                      ? 'col-span-2 flex-row items-baseline justify-between pt-1.5 border-t border-[#E6CBA3]'
                      : ''
                  }`}
                >
                  <dt className="text-[11px] xl:text-xs font-semibold text-[#754E28] leading-tight">
                    {vital.shortLabel}
                    <span className="font-normal text-[#906840] ml-1 text-[10px]">
                      ({vital.labelTh})
                    </span>
                  </dt>
                  <dd
                    className={`mt-0.5 leading-snug ${
                      vital.isMeasured
                        ? 'text-sm xl:text-[15px] font-bold text-[#251407] tabular-nums'
                        : 'text-xs font-medium text-[#8D6C4B]'
                    }`}
                  >
                    {vital.value}
                    {vital.unit ? (
                      <span className="text-[11px] font-medium text-[#6C4927] ml-1">
                        {vital.unit}
                      </span>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </aside>
    </>
  );
};
