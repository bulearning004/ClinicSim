import dotenv from 'dotenv';
dotenv.config({ override: true });
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { CLINICAL_CASES } from './server/cases.js';
import { evaluateSimulation, generatePatientReply } from './server/gemini.js';
import { createCaseSessionToken, validateEncryptionKeyStartup, verifyCaseSessionToken } from './server/session.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  // Validate encryption key configuration at startup (fail-closed)
  validateEncryptionKeyStartup();

  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  // API Route: Health Check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // API Route: Start Simulation (Random Case Selection)
  app.post('/api/simulation/start', (req, res) => {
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
  app.post('/api/simulation/chat', async (req, res) => {
    try {
      const { caseSessionToken, transcript, question } = req.body;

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
      return res.status(500).json({ error: error?.message || 'ไม่สามารถติดต่อผู้ป่วยจำลองได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง' });
    }
  });

  // API Route: Evaluate Simulation
  app.post('/api/simulation/evaluate', async (req, res) => {
    try {
      const { caseSessionToken, transcript, submission } = req.body;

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
      return res.status(500).json({ error: error?.message || 'เกิดข้อผิดพลาดในการประเมินผล กรุณาลองใหม่อีกครั้ง' });
    }
  });

  // Vite middleware in dev or static files in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClinSim Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
