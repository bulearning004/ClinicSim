import serverless from 'serverless-http';
import { createApp } from '../../server/app.js';
import { NETLIFY_MAX_RETRIES, NETLIFY_TIMEOUT_MS } from '../../server/ai.js';

export const netlifyApp = createApp({
  isNetlify: true,
  requireEncryptionKey: true,
  aiOptions: {
    timeoutMs: NETLIFY_TIMEOUT_MS,
    maxRetries: NETLIFY_MAX_RETRIES,
  },
});

export const handler = serverless(netlifyApp);

