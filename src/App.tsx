import React, { useState, useEffect } from 'react';
import { Header } from './components/Header.js';
import { PatientProfileAside } from './components/PatientProfileAside.js';
import { ChatPanel } from './components/ChatPanel.js';
import { LandingView } from './components/LandingView.js';
import { SubmissionModal } from './components/SubmissionModal.js';
import { EvaluationDashboard } from './components/EvaluationDashboard.js';
import { EducationalDisclaimer } from './components/EducationalDisclaimer.js';
import { ConversationMessage, EvaluationResult, LearnerSubmission, PublicPatientData, SimulationState } from './types.js';
import { AlertCircle } from 'lucide-react';

const MAX_LEARNER_TURNS = 30;

// Helper function for safe JSON API requests
async function postJson(url: string, body: any) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const contentType = res.headers.get('content-type') || '';
  let data: any = null;

  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  } else {
    // If server returned HTML (e.g., during proxy reload or server reboot)
    const text = await res.text().catch(() => '');
    if (!res.ok) {
      if (res.status === 502 || res.status === 503) {
        throw new Error('เซิร์ฟเวอร์กำลังรีสตาร์ท กรุณาลองใหม่อีกครั้งใน 2-3 วินาที');
      }
      throw new Error(`เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง (${res.status})`);
    }
    // If somehow 200 returned with HTML
    throw new Error('รูปแบบข้อมูลจากเซิร์ฟเวอร์ไม่ถูกต้อง');
  }

  if (!res.ok) {
    throw new Error(data?.error || `เกิดข้อผิดพลาดจากเซิร์ฟเวอร์ (${res.status})`);
  }

  return data;
}

export default function App() {
  const [simulationState, setSimulationState] = useState<SimulationState>('READY');
  const [caseSessionToken, setCaseSessionToken] = useState<string | null>(null);
  const [patient, setPatient] = useState<PublicPatientData | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState<boolean>(false);
  
  const [learnerSubmission, setLearnerSubmission] = useState<LearnerSubmission | null>(null);
  const [evaluationResult, setEvaluationResult] = useState<EvaluationResult | null>(null);
  const [appError, setAppError] = useState<string | null>(null);

  // Timer effect during active simulation
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (simulationState === 'ACTIVE' && !isSubmissionModalOpen) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [simulationState, isSubmissionModalOpen]);

  // Start new simulation (Random case from server)
  const handleStartSimulation = async () => {
    setIsStarting(true);
    setAppError(null);
    try {
      const data = await postJson('/api/simulation/start', {});
      setCaseSessionToken(data.caseSessionToken);
      setPatient(data.publicPatient);
      setMessages([]);
      setElapsedSeconds(0);
      setLearnerSubmission(null);
      setEvaluationResult(null);
      setSimulationState('ACTIVE');
    } catch (err: any) {
      console.error('Failed to start simulation:', err);
      setAppError(err.message || 'เกิดข้อผิดพลาดในการเริ่มสถานการณ์จำลอง');
    } finally {
      setIsStarting(false);
    }
  };

  // Send message to AI Patient
  const handleSendMessage = async (question: string) => {
    if (!caseSessionToken || isChatLoading) return;

    const currentTurnCount = messages.filter((m) => m.role === 'learner').length;
    if (currentTurnCount >= MAX_LEARNER_TURNS) return;

    const now = new Date();
    const timeString = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const learnerMsg: ConversationMessage = {
      id: `learner-${Date.now()}`,
      role: 'learner',
      content: question,
      timestamp: timeString,
    };

    const newMessages = [...messages, learnerMsg];
    setMessages(newMessages);
    setIsChatLoading(true);
    setAppError(null);

    try {
      const data = await postJson('/api/simulation/chat', {
        caseSessionToken,
        transcript: newMessages,
        question,
      });

      const patientMsg: ConversationMessage = {
        id: `patient-${Date.now()}`,
        role: 'patient',
        content: data.response,
        timestamp: timeString,
      };

      setMessages((prev) => [...prev, patientMsg]);
    } catch (err: any) {
      console.error('Error in chat:', err);
      // Revert transcript so the failed unanswered turn is not stuck in history
      setMessages(messages);
      setAppError(err.message || 'เกิดข้อผิดพลาดในการสื่อสารกับผู้ป่วยจำลอง กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsChatLoading(false);
    }
  };

  // Submit diagnosis & clinical reasoning for evaluation
  const handleEvaluate = async (submission: LearnerSubmission) => {
    if (!caseSessionToken) return;

    setIsEvaluating(true);
    setAppError(null);

    try {
      const data = await postJson('/api/simulation/evaluate', {
        caseSessionToken,
        transcript: messages,
        submission,
      });

      setEvaluationResult(data.evaluation);
      setLearnerSubmission(submission);
      setIsSubmissionModalOpen(false);
      setSimulationState('COMPLETED');
    } catch (err: any) {
      console.error('Error evaluating:', err);
      setAppError(err.message || 'เกิดข้อผิดพลาดในการประเมินผล');
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleRestart = () => {
    setSimulationState('READY');
    setCaseSessionToken(null);
    setPatient(null);
    setMessages([]);
    setElapsedSeconds(0);
    setLearnerSubmission(null);
    setEvaluationResult(null);
    setIsSubmissionModalOpen(false);
    setAppError(null);
  };

  const learnerTurns = messages.filter((m) => m.role === 'learner').length;

  return (
    <div className="flex flex-col h-screen w-full bg-slate-50 text-slate-800 antialiased overflow-hidden select-none">
      {/* Header */}
      <Header
        state={simulationState}
        elapsedSeconds={elapsedSeconds}
        questionCount={learnerTurns}
        maxQuestions={MAX_LEARNER_TURNS}
        onSubmitClick={() => setIsSubmissionModalOpen(true)}
        onRestartClick={handleRestart}
      />

      {/* Global Error Banner if any */}
      {appError && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2 text-xs text-rose-700 flex items-center justify-between z-20">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{appError}</span>
          </div>
          <button
            onClick={() => setAppError(null)}
            className="text-rose-500 hover:text-rose-800 font-bold px-2 py-0.5 text-xs"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Main View Area */}
      <main className="flex flex-1 flex-col lg:flex-row overflow-hidden min-h-0">
        {simulationState === 'READY' && (
          <LandingView onStart={handleStartSimulation} isLoading={isStarting} />
        )}

        {simulationState === 'ACTIVE' && patient && (
          <>
            <PatientProfileAside patient={patient} />
            <ChatPanel
              messages={messages}
              isLoading={isChatLoading}
              onSendMessage={handleSendMessage}
              questionCount={learnerTurns}
              maxQuestions={MAX_LEARNER_TURNS}
              onFinishCase={() => setIsSubmissionModalOpen(true)}
            />
          </>
        )}

        {simulationState === 'COMPLETED' && evaluationResult && (
          <EvaluationDashboard
            evaluation={evaluationResult}
            submission={learnerSubmission}
            onRestart={handleRestart}
          />
        )}
      </main>

      {/* Submission Modal */}
      <SubmissionModal
        isOpen={isSubmissionModalOpen}
        onClose={() => setIsSubmissionModalOpen(false)}
        onSubmit={handleEvaluate}
        isEvaluating={isEvaluating}
      />

      {/* Educational Disclaimer Footer */}
      <EducationalDisclaimer />
    </div>
  );
}
