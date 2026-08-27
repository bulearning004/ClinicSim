import React from 'react';
import { User, Activity, AlertCircle, Heart, Thermometer, Wind, Gauge } from 'lucide-react';
import { PublicPatientData } from '../types.js';

interface PatientProfileAsideProps {
  patient: PublicPatientData;
}

export const PatientProfileAside: React.FC<PatientProfileAsideProps> = ({ patient }) => {
  return (
    <aside className="w-full lg:w-72 xl:w-80 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 sm:p-6 flex flex-col space-y-6 shrink-0">
      {/* Patient Profile Section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[11px] uppercase tracking-widest text-slate-400 font-bold flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-slate-400" />
            Patient Profile
          </h2>
          <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
            OPD Case
          </span>
        </div>

        <div className="space-y-3.5 bg-slate-50/60 p-3.5 rounded-xl border border-slate-100">
          <div className="flex flex-col">
            <span className="text-[11px] text-slate-500 font-medium">ชื่อผู้ป่วย (Name)</span>
            <span className="font-semibold text-slate-800 text-sm">{patient.displayName}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col">
              <span className="text-[11px] text-slate-500 font-medium">อายุ (Age)</span>
              <span className="font-semibold text-slate-800 text-sm">{patient.age} ปี</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] text-slate-500 font-medium">เพศ (Gender)</span>
              <span className="font-semibold text-slate-800 text-sm">{patient.sex}</span>
            </div>
          </div>

          <div className="flex flex-col pt-1 border-t border-slate-200/60">
            <span className="text-[11px] text-slate-500 font-medium">อาการสำคัญ (Chief Complaint)</span>
            <span className="font-medium text-blue-700 text-sm italic mt-0.5 leading-snug">
              "{patient.chiefComplaint}"
            </span>
          </div>

          <div className="flex flex-col pt-1 border-t border-slate-200/60">
            <span className="text-[11px] text-slate-500 font-medium">ลักษณะทั่วไป (Appearance)</span>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              {patient.appearance}
            </p>
          </div>
        </div>
      </div>

      {/* Vital Signs Section */}
      <div className="pt-2">
        <h2 className="text-[11px] uppercase tracking-widest text-slate-400 font-bold mb-3 flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-slate-400" />
          Vital Signs (แรกรับ)
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          {/* BP */}
          <div className="bg-slate-50 border border-slate-200/70 p-2.5 rounded-lg flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider">BP</span>
              <Gauge className="w-3 h-3 text-slate-400" />
            </div>
            <p className="font-bold text-sm text-slate-800 font-mono">{patient.vitalSigns.bloodPressure}</p>
            <span className="text-[9px] text-slate-400">mmHg</span>
          </div>

          {/* HR */}
          <div className="bg-slate-50 border border-slate-200/70 p-2.5 rounded-lg flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider">HR</span>
              <Heart className="w-3 h-3 text-red-400" />
            </div>
            <p className="font-bold text-sm text-slate-800 font-mono">{patient.vitalSigns.heartRate}</p>
            <span className="text-[9px] text-slate-400">bpm</span>
          </div>

          {/* Temp */}
          <div className="bg-slate-50 border border-slate-200/70 p-2.5 rounded-lg flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider">Temp</span>
              <Thermometer className="w-3 h-3 text-amber-500" />
            </div>
            <p className="font-bold text-sm text-slate-800 font-mono">{patient.vitalSigns.temperature}</p>
            <span className="text-[9px] text-slate-400">Oral</span>
          </div>

          {/* SpO2 */}
          <div className="bg-slate-50 border border-slate-200/70 p-2.5 rounded-lg flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider">SpO₂</span>
              <Wind className="w-3 h-3 text-blue-400" />
            </div>
            <p className="font-bold text-sm text-slate-800 font-mono">{patient.vitalSigns.spo2}</p>
            <span className="text-[9px] text-slate-400">Room Air</span>
          </div>

          {/* RR */}
          <div className="bg-slate-50 border border-slate-200/70 p-2.5 rounded-lg col-span-2 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Respiratory Rate (RR)</span>
              <p className="font-bold text-sm text-slate-800 font-mono">{patient.vitalSigns.respiratoryRate}</p>
            </div>
            <span className="text-xs text-slate-400 font-mono">/ min</span>
          </div>
        </div>
      </div>

      {/* Clinical Tip Banner */}
      <div className="mt-auto bg-blue-50/70 border border-blue-100 p-3 rounded-xl flex items-start space-x-2.5">
        <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-900 leading-relaxed">
          <strong className="font-semibold">แนวทางการซักประวัติ:</strong> ถาม Onset, อาการร่วม, ปัจจัยกระตุ้น/บรรเทา, ยาที่ใช้ และคัดกรอง Red Flags ก่อนสรุปผล
        </p>
      </div>
    </aside>
  );
};
