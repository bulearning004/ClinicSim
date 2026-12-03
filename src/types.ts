export type SimulationState = 'READY' | 'WAITING_ROOM' | 'BRIEFING' | 'ACTIVE' | 'SUBMITTING' | 'COMPLETED';

export interface VitalSigns {
  temperature?: string | null;
  heartRate?: string | null;
  respiratoryRate?: string | null;
  bloodPressure?: string | null;
  spo2?: string | null;
}

export interface PublicPatientData {
  portraitKey: string;
  displayName: string;
  age: number;
  sex: string;
  chiefComplaint: string;
  appearance: string;
  vitalSigns?: VitalSigns;
}

export interface ConversationMessage {
  id: string;
  role: 'learner' | 'patient';
  content: string;
  timestamp: string;
}

export interface EvaluationChecklistItem {
  key: string;
  labelTh: string;
  description: string;
  weight: number;
  critical: boolean;
}

export interface LearnerSubmission {
  diagnosis: string;
  reasoning: string;
  nextStep: string;
}

export interface ChecklistAssessmentItem {
  key: string;
  labelTh: string;
  covered: boolean;
  weight: number;
  critical: boolean;
  evidence?: string;
  reason?: string;
}

export interface EvaluationResult {
  historyCoverageScore: number;
  coveredTopics: ChecklistAssessmentItem[];
  missedTopics: ChecklistAssessmentItem[];
  
  diagnosisAssessment: 'appropriate' | 'partially_appropriate' | 'needs_improvement';
  diagnosisFeedback: string;
  reasoningFeedback: string;
  nextStepFeedback: string;
  
  simulationDiagnosis: string;
  scientificExplanation: string;
}
