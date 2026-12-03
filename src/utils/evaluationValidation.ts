import { ChecklistAssessmentItem, EvaluationResult } from '../types.js';

export type ApiRequestErrorKind =
  | 'network'
  | 'http_api'
  | 'non_json_response'
  | 'invalid_json'
  | 'invalid_contract';

export class ApiRequestError extends Error {
  readonly kind: ApiRequestErrorKind;
  readonly status?: number;
  readonly code?: string;

  constructor(
    kind: ApiRequestErrorKind,
    message: string,
    options?: { status?: number; code?: string }
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.kind = kind;
    this.status = options?.status;
    this.code = options?.code;
  }
}

const VALID_DIAGNOSIS_ASSESSMENTS = new Set<EvaluationResult['diagnosisAssessment']>([
  'appropriate',
  'partially_appropriate',
  'needs_improvement',
]);

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isValidChecklistAssessmentItem(
  value: unknown,
  expectedCovered?: boolean
): value is ChecklistAssessmentItem {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const item = value as Record<string, unknown>;
  if (!isNonEmptyString(item.key) || !isNonEmptyString(item.labelTh)) {
    return false;
  }
  if (typeof item.covered !== 'boolean') {
    return false;
  }
  if (expectedCovered !== undefined && item.covered !== expectedCovered) {
    return false;
  }
  if (typeof item.weight !== 'number' || !Number.isFinite(item.weight) || item.weight < 0) {
    return false;
  }
  if (typeof item.critical !== 'boolean') {
    return false;
  }
  if (item.evidence !== undefined && typeof item.evidence !== 'string') {
    return false;
  }
  if (item.reason !== undefined && typeof item.reason !== 'string') {
    return false;
  }

  return true;
}

export function isValidEvaluationResult(value: unknown): value is EvaluationResult {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const obj = value as Record<string, unknown>;

  if (
    typeof obj.historyCoverageScore !== 'number' ||
    !Number.isFinite(obj.historyCoverageScore) ||
    obj.historyCoverageScore < 0 ||
    obj.historyCoverageScore > 100
  ) {
    return false;
  }

  if (!Array.isArray(obj.coveredTopics) || !Array.isArray(obj.missedTopics)) {
    return false;
  }

  // Must contain at least one checklist item overall to prevent fabricated empty payloads
  if (obj.coveredTopics.length + obj.missedTopics.length === 0) {
    return false;
  }

  const allCoveredValid = obj.coveredTopics.every((item) =>
    isValidChecklistAssessmentItem(item, true)
  );
  const allMissedValid = obj.missedTopics.every((item) =>
    isValidChecklistAssessmentItem(item, false)
  );

  if (!allCoveredValid || !allMissedValid) {
    return false;
  }

  if (
    typeof obj.diagnosisAssessment !== 'string' ||
    !VALID_DIAGNOSIS_ASSESSMENTS.has(
      obj.diagnosisAssessment as EvaluationResult['diagnosisAssessment']
    )
  ) {
    return false;
  }

  if (
    !isNonEmptyString(obj.diagnosisFeedback) ||
    !isNonEmptyString(obj.reasoningFeedback) ||
    !isNonEmptyString(obj.nextStepFeedback) ||
    !isNonEmptyString(obj.simulationDiagnosis) ||
    !isNonEmptyString(obj.scientificExplanation)
  ) {
    return false;
  }

  return true;
}

export async function parseJsonApiResponse(res: Response): Promise<unknown> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const isJsonContent =
    contentType.includes('application/json') || contentType.includes('+json');

  if (!isJsonContent) {
    // Drain body safely without logging potentially sensitive HTML/proxy payloads
    await res.text().catch(() => '');

    if (!res.ok) {
      if (res.status === 502 || res.status === 503) {
        throw new ApiRequestError(
          'non_json_response',
          'เซิร์ฟเวอร์กำลังรีสตาร์ทหรือไม่พร้อมใช้งานชั่วคราว กรุณาลองใหม่อีกครั้งในอีกสักครู่',
          { status: res.status }
        );
      }
      if (res.status === 504) {
        throw new ApiRequestError(
          'non_json_response',
          'การประมวลผลใช้เวลานานเกินกำหนด (504 Timeout) กรุณาลองส่งคำขอใหม่อีกครั้ง',
          { status: res.status }
        );
      }
      throw new ApiRequestError(
        'non_json_response',
        `เซิร์ฟเวอร์ตอบกลับไม่ใช่ข้อมูล JSON (HTTP ${res.status}) กรุณาลองใหม่อีกครั้ง`,
        { status: res.status }
      );
    }

    throw new ApiRequestError(
      'non_json_response',
      'เซิร์ฟเวอร์ส่งข้อมูลที่ไม่ใช่ JSON กลับมา (อาจเป็นหน้า HTML สำรองจากเส้นทาง API) กรุณาลองใหม่อีกครั้ง',
      { status: res.status }
    );
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new ApiRequestError(
      'invalid_json',
      'ไม่สามารถอ่านข้อมูล JSON ที่ได้รับจากเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง',
      { status: res.status }
    );
  }

  if (!res.ok) {
    const errObj =
      data && typeof data === 'object' && !Array.isArray(data)
        ? (data as { error?: unknown; code?: unknown })
        : null;
    const serverMessage =
      typeof errObj?.error === 'string' && errObj.error.trim()
        ? errObj.error.trim()
        : `เกิดข้อผิดพลาดจากเซิร์ฟเวอร์ (HTTP ${res.status})`;
    const serverCode = typeof errObj?.code === 'string' ? errObj.code : undefined;

    throw new ApiRequestError('http_api', serverMessage, {
      status: res.status,
      code: serverCode,
    });
  }

  return data;
}
