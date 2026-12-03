# ClinSim AI — Clinical Simulation (History Taking & Diagnostic Reasoning)

ClinSim AI is an interactive Thai-language clinical simulation web application for healthcare students to practice systematic history taking (text + browser voice), red-flag screening, and diagnostic reasoning.

## Architecture Overview

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Web Speech API (Thai voice input & browser speech synthesis).
- **Backend:** Express (`server/app.ts`) running via `server.ts` locally/in containers and via `netlify/functions/api.ts` (`serverless-http`) on Netlify.
- **AI Provider:** Bangkok University Model Portal (OpenAI-compatible Chat Completions API)
  - **Endpoint:** `https://model.bu.ac.th/v1/chat/completions`
  - **Model:** `bu-nai/gemma-4-31b-it`
  - Used server-side for both simulated patient replies and clinical evaluation (`server/ai.ts`).
- **Session Security:** Server-only case facts and checklists protected by AES-256-GCM encrypted opaque session tokens (`server/session.ts`).
- **Deterministic Scoring:** History coverage score (0–100%) is computed deterministically on the server from validated checklist weights.

## Environment Variables

Copy `.env.example` to `.env` for local development (never commit `.env`), or configure these server-side secrets in **Netlify Site Configuration → Environment Variables** / AI Studio Secrets:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `BU_AI_API_KEY` | **Yes** | Server-side Bearer API key for `https://model.bu.ac.th/v1/chat/completions`. Read only on the server; never prefix with `VITE_` or expose to the browser. |
| `CASE_SESSION_ENCRYPTION_KEY` | **Yes on Netlify** (recommended in standalone production) | Dedicated secret for AES-256-GCM session token encryption (64-char hex, 32-byte base64, or passphrase). Keep separate from `BU_AI_API_KEY`. On Netlify, missing this variable returns a JSON configuration error and rejects session creation/verification (no default key is used). |
| `APP_URL` | Optional | Hosted application URL. |

> **Generating a strong `CASE_SESSION_ENCRYPTION_KEY`:** You can generate a 32-byte hex key locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

## Local Development

```bash
npm install
npm run dev
```

The development server starts on `http://localhost:3000` (or `process.env.PORT`).

## Type Check, Production Build & Standalone Start

```bash
npm run lint
npm run build
npm start
```

- `dist/` contains **only** the public Vite frontend and static media assets (no server bundle, no server source maps, and no hidden case data).
- `build/server.cjs` contains the standalone Node/Express production server bundle started by `npm start`.

## Netlify Deployment

Netlify builds using `netlify.toml` at the project root:
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Functions directory:** `netlify/functions` (`netlify/functions/api.ts`)
- **Routing:** `/api/*` → `/.netlify/functions/api/:splat` (`status = 200`, `force = true`) before the `/*` → `/index.html` SPA fallback.
- **Netlify timeout policy:** On Netlify Functions only, BU Model Portal requests run as a single attempt with a 54-second timeout covering both response headers and reading the response body, returning a Thai JSON `504` timeout error so learners can retry without losing their interview or draft. Standalone server mode (`npm start`) keeps its existing timeout (`35s` chat / `90s` evaluation) and retry settings.

Configure both `BU_AI_API_KEY` and `CASE_SESSION_ENCRYPTION_KEY` in **Netlify Site Configuration → Environment Variables** before deploying.
