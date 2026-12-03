import { VitalSigns } from '../types.js';

export type VitalSignKey =
  | 'bloodPressure'
  | 'temperature'
  | 'heartRate'
  | 'respiratoryRate'
  | 'spo2';

export interface FormattedVitalSign {
  key: VitalSignKey;
  shortLabel: string;
  labelTh: string;
  value: string;
  unit: string;
  isMeasured: boolean;
}

const NOT_MEASURED_LABEL = 'ยังไม่ได้วัด';

function normalizeNumericValue(raw: string | null | undefined, stripPatterns: RegExp[]): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let cleaned = raw.trim();
  if (!cleaned) return null;

  for (const pattern of stripPatterns) {
    cleaned = cleaned.replace(pattern, '');
  }
  cleaned = cleaned.trim();
  return cleaned || null;
}

/**
 * Formats instructor-approved fixed intake vital signs without inventing or randomizing values.
 * Missing measurements are explicitly shown as "ยังไม่ได้วัด".
 */
export function formatIntakeVitals(vitalSigns?: VitalSigns | null): FormattedVitalSign[] {
  const bp = normalizeNumericValue(vitalSigns?.bloodPressure, [/mmHg/gi]);
  const temp = normalizeNumericValue(vitalSigns?.temperature, [/°\s*C/gi, /C$/gi]);
  const pulse = normalizeNumericValue(vitalSigns?.heartRate, [/\/\s*min/gi, /bpm/gi, /ครั้ง\/นาที/gi]);
  const rr = normalizeNumericValue(vitalSigns?.respiratoryRate, [/\/\s*min/gi, /ครั้ง\/นาที/gi]);
  const spo2 = normalizeNumericValue(vitalSigns?.spo2, [/%/g]);

  return [
    {
      key: 'bloodPressure',
      shortLabel: 'BP',
      labelTh: 'ความดันโลหิต',
      value: bp ?? NOT_MEASURED_LABEL,
      unit: bp ? 'mmHg' : '',
      isMeasured: Boolean(bp),
    },
    {
      key: 'temperature',
      shortLabel: 'Temp',
      labelTh: 'อุณหภูมิ',
      value: temp ?? NOT_MEASURED_LABEL,
      unit: temp ? '°C' : '',
      isMeasured: Boolean(temp),
    },
    {
      key: 'heartRate',
      shortLabel: 'Pulse',
      labelTh: 'ชีพจร',
      value: pulse ?? NOT_MEASURED_LABEL,
      unit: pulse ? 'bpm' : '',
      isMeasured: Boolean(pulse),
    },
    {
      key: 'respiratoryRate',
      shortLabel: 'RR',
      labelTh: 'อัตราการหายใจ',
      value: rr ?? NOT_MEASURED_LABEL,
      unit: rr ? 'ครั้ง/นาที' : '',
      isMeasured: Boolean(rr),
    },
    {
      key: 'spo2',
      shortLabel: 'SpO₂',
      labelTh: 'ออกซิเจนปลายนิ้ว',
      value: spo2 ?? NOT_MEASURED_LABEL,
      unit: spo2 ? '%' : '',
      isMeasured: Boolean(spo2),
    },
  ];
}
