import dotenv from 'dotenv';
dotenv.config({ override: process.env.NODE_ENV !== 'production' });
import express from 'express';
import fs from 'fs';
import path from 'path';
import { app } from './server/app.js';

function resolveDistPath(): string {
  const candidates: string[] = [path.join(process.cwd(), 'dist')];

  if (typeof __dirname === 'string') {
    candidates.push(
      path.resolve(__dirname, '..', 'dist'),
      path.join(__dirname, 'dist'),
      __dirname
    );
  }

  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, 'index.html'))) {
      return candidate;
    }
  }

  return path.join(process.cwd(), 'dist');
}

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.argv[1]?.endsWith('server.cjs'));

  // Vite middleware in dev or static files in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = resolveDistPath();
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClinSim Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

