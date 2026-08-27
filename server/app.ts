import express, { Router, Request, Response } from 'express';
import { CLINICAL_CASES } from './cases.js';
import { evaluateSimulation, generatePatientReply } from './gemini.js';
import { createCaseSessionToken, validateEncryptionKeyStartup, verifyCaseSessionToken } from './session.js';

export function createApiRouter(): Router {
  const router = Router();

  // API Route: Health Check
  router.get('/health', (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      time: new Date().toISOString(),
      service: 'Clinical Simulation API',
      runtime: process.env.NETLIFY ? 'netlify-function' : 'express-server',
    });
  });

  // API Route: Start Simulation (Random Case Selection)
  router.post('/simulation/start', (req: Request, res: Response) => {
    try {
      const caseKeys = Object.keys(CLINICAL_CASES);
      const randomIndex = Math.floor(Math.random() * caseKeys.length);
      const selectedCaseKey = caseKeys[randomIndex];
      const selectedCase = CLINICAL_CASES[selectedCaseKey];

      if (!selectedCase) {
        return res.status(500).json({ error: 'Failed to initialize clinical case' });
      }

      const caseSessionToken = createCaseSessionToken(selectedCase.id);

      // Return ONLY public patient details and opaque session token
      return res.json({
        caseSessionToken,
        publicPatient: selectedCase.publicPatient,
      });
    } catch (error) {
      console.error('Error starting simulation:', error);
      return res.status(500).json({ error: 'เกิดข้อผิดพลาดในการเริ่มต้นสถานการณ์จำลอง' });
    }
  });

  // API Route: Patient Chat
  router.post('/simulation/chat', async (req: Request, res: Response) => {
    try {
      const { caseSessionToken, transcript, question } = req.body || {};

      if (!question || typeof question !== 'string' || !question.trim()) {
        return res.status(400).json({ error: 'กรุณาระบุคำถามที่ต้องการถามผู้ป่วย' });
      }

      if (question.length > 500) {
        return res.status(400).json({ error: 'คำถามต้องไม่เกิน 500 ตัวอักษร' });
      }

      const session = verifyCaseSessionToken(caseSessionToken);
      if (!session || !CLINICAL_CASES[session.caseId]) {
        return res.status(401).json({ error: 'Session ไม่ถูกต้องหรือหมดอายุ กรุณาเริ่มใหม่อีกครั้ง' });
      }

      const clinicalCase = CLINICAL_CASES[session.caseId];
      const sanitizedTranscript = Array.isArray(transcript) ? transcript : [];

      const reply = await generatePatientReply(clinicalCase, sanitizedTranscript, question.trim());
      return res.json({ response: reply });
    } catch (error: any) {
      console.error('Error in patient chat:', error);
      return res.status(500).json({
        error: error?.message || 'ไม่สามารถติดต่อผู้ป่วยจำลองได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // API Route: Evaluate Simulation
  router.post('/simulation/evaluate', async (req: Request, res: Response) => {
    try {
      const { caseSessionToken, transcript, submission } = req.body || {};

      if (!submission || !submission.diagnosis || !submission.reasoning || !submission.nextStep) {
        return res.status(400).json({ error: 'กรุณากรอกข้อมูลการวินิจฉัย เหตุผล และแผนการรักษาให้ครบถ้วน' });
      }

      const session = verifyCaseSessionToken(caseSessionToken);
      if (!session || !CLINICAL_CASES[session.caseId]) {
        return res.status(401).json({ error: 'Session ไม่ถูกต้องหรือหมดอายุ' });
      }

      const clinicalCase = CLINICAL_CASES[session.caseId];
      const sanitizedTranscript = Array.isArray(transcript) ? transcript : [];

      const evaluation = await evaluateSimulation(clinicalCase, sanitizedTranscript, submission);
      return res.json({ evaluation });
    } catch (error: any) {
      console.error('Error in evaluation:', error);
      return res.status(500).json({
        error: error?.message || 'เกิดข้อผิดพลาดในการประเมินผล กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  return router;
}

export function createApp(): express.Express {
  // Validate encryption key configuration at startup
  validateEncryptionKeyStartup();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const apiRouter = createApiRouter();

  // Mount router under standard API prefixes as well as root for maximum serverless compatibility
  app.use('/api', apiRouter);
  app.use('/.netlify/functions/api', apiRouter);
  app.use('/', apiRouter);

  return app;
}

export const app = createApp();
