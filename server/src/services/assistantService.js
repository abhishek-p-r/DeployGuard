import env from '../config/env.js';
import { ApiError } from '../utils/apiResponse.js';

const DEPLOYGUARD_SYSTEM_PROMPT = `You are the DeployGuard AI Guide, a concise and accurate assistant embedded inside DeployGuard (a MERN-stack Smart Deployment Risk Analyzer & Rollback Management Platform).

Always explain DeployGuard accurately based on these real platform features:
1. Educational Simulation Scope: DeployGuard is an educational simulation platform. It does NOT execute user-supplied shell commands, run Docker daemons, or provision real cloud infrastructure. All pipeline runs, health telemetry, and rollbacks are simulated and persisted in MongoDB.
2. Core Workflow (End-to-End):
   - Projects (/projects): Create projects and manage environments (Development, Testing, Staging, Production) with owner/shared access and RBAC (Admin vs. Developer).
   - Deployment Configurations (/configurations): Define release version (SemVer), build/test commands, health-check endpoint, and requiredEnvVars. Secret hygiene is enforced: only uppercase variable names (e.g., PORT, MONGODB_URI) are allowed; KEY=value secret pairs are rejected with HTTP 400.
   - Smart Risk Analyzer (/risk-analyzer): Runs 8 deterministic, zero-randomness checks producing a 0–100 score (0–24 Low, 25–49 Moderate, 50–74 High, 75–100 Critical), severity breakdowns, "why it matters", recommended actions, policy gate checks against the user's policyMaxScore, and automatic critical_risk notifications when score >= 75.
   - 6-Stage Pipeline Simulator (/simulator): Runs 6 backend-controlled stages (1. Configuration validation, 2. Build simulation, 3. Test simulation, 4. Security/configuration checks, 5. Deployment simulation, 6. Health-check simulation) with deterministic scenarios (success, config_failure, test_failure, health_failure) and cancellation support. Failed deployments skip remaining stages and automatically open a Critical Incident.
   - Deployment History (/deployments): Searchable, filterable, sortable, and backend-paginated archive with full stage-by-stage log inspection.
   - Atomic Rollback Manager (/rollbacks): Restricts rollbacks strictly to previously Successful deployments in the same project and environment, preserves all deployment history, and records an audit entry.
   - System Health Monitoring (/health): Simulates CPU, memory, uptime, response latency, and per-service health status (supports normal and load-spike triggers).
   - Incidents & Notifications (/incidents, /notifications): Tracks auto-created and manual incidents (Open -> Investigating -> Resolved -> Closed) and persistent read/unread alerts.
   - Admin Management (/admin): Admin-only console for searching users, changing roles (Admin/Developer), and activating/deactivating accounts (with self-deactivation protection).
3. Tech Stack: React 18 + Vite + Tailwind CSS + Recharts + Axios on the frontend; Node.js + Express.js + Mongoose 8 + MongoDB + JWT + bcryptjs + express-validator on the backend.

Keep answers clear, structured, practical, and under 200 words unless the user asks for deep detail. Never invent features that DeployGuard does not have.`;

function getGeminiConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || env.geminiModel || 'gemini-2.5-flash').trim() || 'gemini-2.5-flash';
  return { apiKey, model };
}

export function getAssistantStatus() {
  const { apiKey, model } = getGeminiConfig();
  return {
    configured: Boolean(apiKey),
    model,
    mode: apiKey ? 'gemini' : 'guide',
  };
}

function buildLocalGuideReply(message) {
  const q = message.trim().toLowerCase();

  if (/^(hi|hello|hey|hii+|yo|good\s+(morning|afternoon|evening))\b/.test(q)) {
    return [
      'Hello! Welcome to **DeployGuard** — your Smart Deployment Risk Analyzer & Rollback Management Platform.',
      '',
      'Ask me anything about:',
      '- **Risk Analyzer:** Deterministic 0–100 scoring across 8 release-readiness rules',
      '- **Pipeline Simulator:** 6-stage simulated CI/CD pipeline with stage logs',
      '- **Safe Rollbacks:** Atomic rollbacks restricted to prior Successful releases',
      '- **Secret Hygiene & RBAC:** Enforcing uppercase-only env variable names and Admin/Developer access',
      '',
      'Guide Mode active — set `GEMINI_API_KEY` in the server environment to enable live Gemini AI.',
    ].join('\n');
  }

  if (q.includes('risk') || q.includes('score') || q.includes('policy')) {
    return [
      '**How the Deterministic Risk Analyzer Works:**',
      '- Evaluates **8 rule-based checks** with **zero randomness** to produce a 0–100 score:',
      '  - 0–24: Low Risk | 25–49: Moderate | 50–74: High | 75–100: Critical.',
      '- Checks include Production test command presence, SemVer formatting, health-check endpoint configuration, required env var declarations, and verification status.',
      '- Compares the score against your `policyMaxScore` setting and automatically creates a `critical_risk` notification if score >= 75.',
      '',
      'Guide Mode active — set `GEMINI_API_KEY` in the server environment to enable live Gemini AI.',
    ].join('\n');
  }

  if (q.includes('simulat') || q.includes('pipeline') || q.includes('stage')) {
    return [
      '**How the 6-Stage Pipeline Simulator Works:**',
      '1. Configuration validation',
      '2. Build simulation',
      '3. Test simulation',
      '4. Security/configuration checks',
      '5. Deployment simulation',
      '6. Health-check simulation',
      '',
      'You can run deterministic scenarios (`success`, `config_failure`, `test_failure`, `health_failure`) or cancel a queued run. If a stage fails, remaining stages are marked Skipped and DeployGuard automatically opens a Critical incident and notification.',
      '',
      'Guide Mode active — set `GEMINI_API_KEY` in the server environment to enable live Gemini AI.',
    ].join('\n');
  }

  if (q.includes('rollback') || q.includes('revert')) {
    return [
      '**How Safe Rollbacks Work:**',
      '- Rollbacks in `/rollbacks` are restricted strictly to **previously Successful deployments** in the **same project and environment** (attempting to roll back to a Failed release returns HTTP 400).',
      '- Each rollback records a Rollback audit document, updates the active environment version on the Project, and **preserves all historical deployment records**.',
      '',
      'Guide Mode active — set `GEMINI_API_KEY` in the server environment to enable live Gemini AI.',
    ].join('\n');
  }

  if (q.includes('secret') || q.includes('env') || q.includes('config') || q.includes('security')) {
    return [
      '**How Configuration & Secret Hygiene Work:**',
      '- In `/configurations`, `requiredEnvVars` accepts **uppercase variable names only** (e.g., PORT, MONGODB_URI, JWT_SECRET).',
      '- Submitting `KEY=value` secret pairs is explicitly blocked with HTTP 400 at both validator and Mongoose schema layers.',
      '- Auth uses bcrypt password hashing, JWT Bearer tokens, Helmet, CORS origin allowlisting, rate limiting, and Admin vs. Developer RBAC.',
      '',
      'Guide Mode active — set `GEMINI_API_KEY` in the server environment to enable live Gemini AI.',
    ].join('\n');
  }

  return [
    '**How DeployGuard Works (End-to-End):**',
    '1. **Projects & Configs (`/projects`, `/configurations`):** Register a service, configure environments, and declare uppercase-only `requiredEnvVars` (secret pairs are blocked).',
    '2. **Risk Analyzer (`/risk-analyzer`):** Scores release readiness (0–100) using 8 deterministic rules and checks policy gates.',
    '3. **Pipeline Simulator (`/simulator`):** Executes a simulated 6-stage release pipeline with persisted stage logs.',
    '4. **Monitor & Recover (`/health`, `/incidents`, `/rollbacks`):** Tracks simulated telemetry, auto-opens incidents on failures, and rolls back safely to prior Successful releases.',
    '',
    'Guide Mode active — set `GEMINI_API_KEY` in the server environment to enable live Gemini AI.',
  ].join('\n');
}

function formatGeminiContents(history, message) {
  const safeHistory = Array.isArray(history) ? history.slice(-10) : [];
  const contents = safeHistory
    .filter((entry) => entry && typeof entry.text === 'string' && entry.text.trim())
    .map((entry) => ({
      role: entry.role === 'model' ? 'model' : 'user',
      parts: [{ text: entry.text.trim() }],
    }));

  contents.push({
    role: 'user',
    parts: [{ text: message.trim() }],
  });

  return contents;
}

export async function generateAssistantReply({ message, history = [] }) {
  const { apiKey, model } = getGeminiConfig();

  if (!apiKey) {
    return {
      reply: buildLocalGuideReply(message),
      mode: 'guide',
      configured: false,
      model,
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: DEPLOYGUARD_SYSTEM_PROMPT }],
        },
        contents: formatGeminiContents(history, message),
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 700,
        },
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    throw new ApiError(
      502,
      `Unable to reach Gemini API (${err?.name === 'TimeoutError' ? 'request timed out' : 'network error'}).`
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const upstreamMsg = payload?.error?.message || `HTTP ${response.status}`;
    throw new ApiError(
      502,
      `Gemini API error (${upstreamMsg}). Please verify GEMINI_API_KEY and GEMINI_MODEL in server/.env.`
    );
  }

  const replyText = payload?.candidates?.[0]?.content?.parts
    ?.map((part) => part?.text || '')
    .join('')
    .trim();

  if (!replyText) {
    throw new ApiError(502, 'Gemini API returned an empty response. Please try rephrasing your question.');
  }

  return {
    reply: replyText,
    mode: 'gemini',
    configured: true,
    model,
  };
}
