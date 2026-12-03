import express, { Router, Request, Response, NextFunction } from 'express';
import { ConversationMessage, LearnerSubmission } from '../src/types.js';
import { CLINICAL_CASES } from './cases.js';
import { BuAiCallOptions, BuAiError, evaluateSimulation, generatePatientReply } from './ai.js';
import {
  SessionConfigError,
  SessionKeyOptions,
  createCaseSessionToken,
  validateEncryptionKeyStartup,
  verifyCaseSessionToken,
} from './session.js';

export interface CreateAppOptions {
  aiOptions?: BuAiCallOptions;
  /** True when running inside Netlify Functions. */
  isNetlify?: boolean;
  /** Require CASE_SESSION_ENCRYPTION_KEY to be explicitly configured (automatically true on Netlify). */
  requireEncryptionKey?: boolean;
}

const MAX_TRANSCRIPT_MESSAGES = 120;
const MAX_DIAGNOSIS_LENGTH = 300;
const MAX_TEXTAREA_LENGTH = 1500;

function sanitizeTranscriptInput(rawTranscript: unknown): ConversationMessage[] {
  if (!Array.isArray(rawTranscript)) {
    return [];
  }

  const sanitized: ConversationMessage[] = [];
  for (let i = 0; i < rawTranscript.length && sanitized.length < MAX_TRANSCRIPT_MESSAGES; i++) {
    const raw = rawTranscript[i];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      continue;
    }
    const item = raw as Record<string, unknown>;
    if (item.role !== 'learner' && item.role !== 'patient') {
      continue;
    }
    if (typeof item.content !== 'string') {
      continue;
    }
    const content = item.content.trim();
    if (!content) {
      continue;
    }

    sanitized.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 80) : `msg-${i + 1}`,
      role: item.role,
      content: content.slice(0, 2000),
      timestamp:
        typeof item.timestamp === 'string' && item.timestamp.trim()
          ? item.timestamp.trim().slice(0, 32)
          : '',
    });
  }

  return sanitized;
}

function validateSubmissionInput(rawSubmission: unknown): {
  submission?: LearnerSubmission;
  error?: string;
} {
  if (!rawSubmission || typeof rawSubmission !== 'object' || Array.isArray(rawSubmission)) {
    return { error: 'กรุณากรอกข้อมูลการวินิจฉัย เหตุผล และแผนการรักษาให้ครบถ้วน' };
  }

  const obj = rawSubmission as Record<string, unknown>;
  const diagnosis = typeof obj.diagnosis === 'string' ? obj.diagnosis.trim() : '';
  const reasoning = typeof obj.reasoning === 'string' ? obj.reasoning.trim() : '';
  const nextStep = typeof obj.nextStep === 'string' ? obj.nextStep.trim() : '';

  if (!diagnosis || !reasoning || !nextStep) {
    return { error: 'กรุณากรอกข้อมูลการวินิจฉัย เหตุผล และแผนการรักษาให้ครบถ้วน' };
  }

  if (diagnosis.length > MAX_DIAGNOSIS_LENGTH) {
    return { error: `การวินิจฉัยโรคหลักต้องไม่เกิน ${MAX_DIAGNOSIS_LENGTH} ตัวอักษร` };
  }

  if (reasoning.length > MAX_TEXTAREA_LENGTH || nextStep.length > MAX_TEXTAREA_LENGTH) {
    return { error: `เหตุผลทางคลินิกและแผนการขั้นต่อไปต้องไม่เกิน ${MAX_TEXTAREA_LENGTH} ตัวอักษร` };
  }

  return {
    submission: {
      diagnosis,
      reasoning,
      nextStep,
    },
  };
}

export function createApiRouter(options: CreateAppOptions = {}): Router {
  const router = Router();
  const aiOptions = options.aiOptions ?? {};
  const isNetlify = Boolean(options.isNetlify || process.env.NETLIFY);
  const sessionKeyOptions: SessionKeyOptions = {
    requireConfiguredKey: Boolean(options.requireEncryptionKey || isNetlify),
  };

  // API Route: Health Check
  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      time: new Date().toISOString(),
      service: 'Clinical Simulation API',
      runtime: isNetlify ? 'netlify-function' : 'express-server',
    });
  });

  // API Route: Start Simulation (Random Case Selection)
  router.post('/simulation/start', (_req: Request, res: Response) => {
    try {
      const caseKeys = Object.keys(CLINICAL_CASES);
      const randomIndex = Math.floor(Math.random() * caseKeys.length);
      const selectedCaseKey = caseKeys[randomIndex];
      const selectedCase = CLINICAL_CASES[selectedCaseKey];

      if (!selectedCase) {
        return res.status(500).json({ error: 'Failed to initialize clinical case', code: 'init_failed' });
      }

      const caseSessionToken = createCaseSessionToken(
        selectedCase.id,
        undefined,
        sessionKeyOptions
      );

      // Return ONLY public patient details and opaque session token
      return res.status(200).json({
        caseSessionToken,
        publicPatient: selectedCase.publicPatient,
      });
    } catch (error: unknown) {
      if (error instanceof SessionConfigError) {
        console.error('Error starting simulation:', { code: error.code, status: error.httpStatus });
        return res.status(error.httpStatus).json({
          error: error.message,
          code: error.code,
        });
      }
      console.error('Error starting simulation: initialization_failed');
      return res.status(500).json({
        error: 'เกิดข้อผิดพลาดในการเริ่มต้นสถานการณ์จำลอง',
        code: 'start_failed',
      });
    }
  });

  // API Route: Patient Chat
  router.post('/simulation/chat', async (req: Request, res: Response) => {
    try {
      const { caseSessionToken, transcript, question } = req.body || {};

      if (!question || typeof question !== 'string' || !question.trim()) {
        return res.status(400).json({ error: 'กรุณาระบุคำถามที่ต้องการถามผู้ป่วย', code: 'invalid_question' });
      }

      if (question.length > 500) {
        return res.status(400).json({ error: 'คำถามต้องไม่เกิน 500 ตัวอักษร', code: 'question_too_long' });
      }

      const session = verifyCaseSessionToken(caseSessionToken, sessionKeyOptions);
      if (!session || !CLINICAL_CASES[session.caseId]) {
        return res.status(401).json({
          error: 'Session ไม่ถูกต้องหรือหมดอายุ กรุณาเริ่มใหม่อีกครั้ง',
          code: 'invalid_session',
        });
      }

      const clinicalCase = CLINICAL_CASES[session.caseId];
      const sanitizedTranscript = sanitizeTranscriptInput(transcript);

      const reply = await generatePatientReply(
        clinicalCase,
        sanitizedTranscript,
        question.trim(),
        aiOptions
      );
      return res.status(200).json({ response: reply });
    } catch (error: unknown) {
      if (error instanceof SessionConfigError) {
        console.error('Error in patient chat:', { code: error.code, status: error.httpStatus });
        return res.status(error.httpStatus).json({
          error: error.message,
          code: error.code,
        });
      }
      const status = error instanceof BuAiError ? error.httpStatus : 500;
      const code = error instanceof BuAiError ? error.code : 'chat_error';
      const message =
        error instanceof BuAiError && error.message
          ? error.message
          : 'ไม่สามารถติดต่อผู้ป่วยจำลองได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง';
      console.error('Error in patient chat:', { code, status });
      return res.status(status).json({ error: message, code });
    }
  });

  // API Route: Evaluate Simulation
  router.post('/simulation/evaluate', async (req: Request, res: Response) => {
    try {
      const { caseSessionToken, transcript, submission } = req.body || {};

      if (transcript !== undefined && !Array.isArray(transcript)) {
        return res.status(400).json({
          error: 'รูปแบบบันทึกบทสนทนาไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง',
          code: 'invalid_transcript',
        });
      }

      const validatedSubmission = validateSubmissionInput(submission);
      if (!validatedSubmission.submission) {
        return res.status(400).json({
          error: validatedSubmission.error || 'กรุณากรอกข้อมูลการวินิจฉัย เหตุผล และแผนการรักษาให้ครบถ้วน',
          code: 'invalid_submission',
        });
      }

      const session = verifyCaseSessionToken(caseSessionToken, sessionKeyOptions);
      if (!session || !CLINICAL_CASES[session.caseId]) {
        return res.status(401).json({
          error: 'Session ไม่ถูกต้องหรือหมดอายุ กรุณาเริ่มสถานการณ์จำลองใหม่อีกครั้ง',
          code: 'invalid_session',
        });
      }

      const clinicalCase = CLINICAL_CASES[session.caseId];
      const sanitizedTranscript = sanitizeTranscriptInput(transcript);

      const evaluation = await evaluateSimulation(
        clinicalCase,
        sanitizedTranscript,
        validatedSubmission.submission,
        aiOptions
      );

      return res.status(200).json({ evaluation });
    } catch (error: unknown) {
      if (error instanceof SessionConfigError) {
        console.error('Error in evaluation:', { code: error.code, status: error.httpStatus });
        return res.status(error.httpStatus).json({
          error: error.message,
          code: error.code,
        });
      }
      const status = error instanceof BuAiError ? error.httpStatus : 500;
      const code = error instanceof BuAiError ? error.code : 'evaluation_error';
      const message =
        error instanceof BuAiError && error.message
          ? error.message
          : 'เกิดข้อผิดพลาดในการประเมินผล กรุณาลองใหม่อีกครั้ง';
      console.error('Error in evaluation:', { code, status });
      return res.status(status).json({ error: message, code });
    }
  });

  return router;
}

export function createApp(options: CreateAppOptions = {}): express.Express {
  const isNetlify = Boolean(options.isNetlify || process.env.NETLIFY);
  const requireEncryptionKey = Boolean(options.requireEncryptionKey || isNetlify);

  // Validate encryption key configuration at startup (logs warning without crashing function init)
  validateEncryptionKeyStartup({ requireConfiguredKey: requireEncryptionKey });

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Return structured JSON for malformed JSON or oversized payloads instead of Express HTML error pages
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (!err || typeof err !== 'object') {
      return next(err);
    }
    const errObj = err as { status?: number; type?: string };
    if (errObj.type === 'entity.too.large' || errObj.status === 413) {
      return res.status(413).json({
        error: 'ขนาดข้อมูลที่ส่งมีขนาดใหญ่เกินกำหนด กรุณาลดความยาวข้อความแล้วลองใหม่',
        code: 'payload_too_large',
      });
    }
    if (errObj.type === 'entity.parse.failed' || errObj.status === 400) {
      return res.status(400).json({
        error: 'รูปแบบคำขอ JSON ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง',
        code: 'invalid_json_body',
      });
    }
    return next(err);
  });

  const apiRouter = createApiRouter(options);

  // Mount router under standard API prefixes with explicit JSON 404 guards so /api/* never falls back to HTML
  app.use('/api', apiRouter);
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'ไม่พบเส้นทาง API ที่ร้องขอ',
      code: 'api_not_found',
    });
  });

  app.use('/.netlify/functions/api', apiRouter);
  app.use('/.netlify/functions/api', (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'ไม่พบเส้นทาง API ที่ร้องขอ',
      code: 'api_not_found',
    });
  });

  // Root mount preserved for serverless compatibility (no catch-all on Express so SPA routes pass through)
  app.use('/', apiRouter);

  if (isNetlify) {
    app.use((_req: Request, res: Response) => {
      res.status(404).json({
        error: 'ไม่พบเส้นทาง API ที่ร้องขอ',
        code: 'api_not_found',
      });
    });
  }

  // Final JSON error handler for API requests so Express never returns HTML error pages
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      return next(err);
    }
    const isApiRequest =
      isNetlify ||
      req.path.startsWith('/api') ||
      req.path.startsWith('/.netlify/functions/api');
    if (isApiRequest) {
      console.error('Unhandled API middleware error:', { path: req.path });
      return res.status(500).json({
        error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง',
        code: 'internal_server_error',
      });
    }
    return next(err);
  });

  return app;
}

export const app = createApp();


