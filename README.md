<p align="center">
  <img src="client/public/deployguard-logo.jpg" alt="DeployGuard Logo" width="320" />
</p>

# DeployGuard — Smart Deployment Risk Analyzer & Rollback Management Platform

> **Educational Simulation Notice:** DeployGuard is an educational deployment risk analysis and pipeline simulation platform. It **does not** provision live cloud infrastructure, execute user-supplied shell commands, or monitor physical servers. All pipeline executions, health telemetry, and rollback operations are clearly labelled as **simulated**.

---

## 1. Project Introduction

**DeployGuard** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) SaaS platform designed to help software development teams evaluate release readiness before deployment, run deterministic deployment pipeline simulations, track failures and incidents, monitor simulated application health, and execute safe version rollbacks.

---

## 2. Problem Statement

Engineering teams frequently ship new application releases without systematically verifying environment variable contracts, automated test coverage, health-check endpoints, or version formatting. When an unverified release fails in production, teams often lack structured incident tracking and fast, auditable rollback workflows.

DeployGuard addresses these gaps by providing:
- **Explainable, deterministic risk scoring (0–100)** instead of opaque or random numbers.
- **Controlled 6-stage release pipeline simulation** that persists every stage's logs and transitions.
- **Safe simulated rollbacks** restricted strictly to previously successful deployments without erasing history.
- **Automated incident creation** and **in-app notifications** tied to deployment outcomes.

---

## 3. Key Features

- **JWT & RBAC Authentication:** Registration, login, logout, profile & settings updates, bcrypt password hashing, rate-limited auth endpoints, `Admin` vs. `Developer` role/ownership isolation, and a dedicated **Admin Management** console (`/admin`) for role and account-status control.
- **Operations Dashboard:** Database-driven summary cards, 4 Recharts visualizations (success vs. failure, activity over time, risk distribution, project-wise stats), recent activity feeds, and interactive filters (date range, project, status, risk level).
- **Project & Configuration Management:** Full CRUD for projects, per-environment settings (`Development`, `Testing`, `Staging`, `Production`), and deployment configurations that enforce **variable names only** (explicitly rejecting `KEY=value` secret pairs).
- **Smart Deployment Risk Analyzer:** Rule-based scoring engine evaluating 8 deterministic checks with severity badges, point breakdowns, "why it matters" explanations, recommended actions, and policy gate status.
- **Deployment Pipeline Simulator:** 6-stage backend-controlled pipeline (`Configuration validation`, `Build simulation`, `Test simulation`, `Security/configuration checks`, `Deployment simulation`, `Health-check simulation`) with deterministic success/failure scenarios and cancellation support.
- **Deployment History:** Searchable, filterable, sortable, and backend-paginated release archive with full stage log inspection.
- **Rollback Management:** Lists previously `Successful` deployments per project/environment, enforces safety validation, records rollback reasons, updates active version, and preserves all historical deployment records.
- **System Health Monitoring (Simulated):** Simulated CPU, memory, uptime, response latency, and per-service health charts stored in MongoDB with interactive normal/load-spike simulation triggers.
- **Incident Management:** Automatic incident creation on simulated deployment failure plus manual reporting, status transitions (`Open` -> `Investigating` -> `Resolved` -> `Closed`), and resolution notes.
- **In-App Notifications:** Persistent read/unread alerts for deployments, critical risks, rollbacks, and incidents.
- **DeployGuard AI Guide Bot (Gemini-Ready):** Interactive floating assistant (`AssistantWidget`) available across public and dashboard pages with structured markdown rendering, expand/compact mode, copy-reply button, typing animation, and keyboard shortcuts (`Enter` / `Esc`) — connects to Google Gemini (`GEMINI_API_KEY` in server environment) with a grounded Built-in Guide fallback when no key is set.

---

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router 6, Tailwind CSS 3, Axios, Recharts, Lucide React |
| **Backend** | Node.js, Express.js, Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator` |
| **Security** | `helmet`, `cors`, `express-rate-limit`, bcrypt salt-hashing, ownership & RBAC middleware |
| **Database** | MongoDB (local MongoDB 8.2 or MongoDB Atlas) |
| **Testing** | Vitest, Supertest, React Testing Library, `@testing-library/jest-dom`, `jsdom` |

---

## 5. Architecture Diagram

```mermaid
flowchart LR
    Client["React + Vite + Tailwind UI"] -->|HTTPS / REST + Bearer JWT| API["Express.js REST API"]
    API --> AuthMW["Auth, RBAC, Rate Limit & Validators"]
    AuthMW --> Controllers["Controllers"]
    Controllers --> RiskEngine["Risk Scoring Service (Deterministic)"]
    Controllers --> SimEngine["6-Stage Pipeline Simulator"]
    Controllers --> RollbackSvc["Atomic Rollback Service"]
    Controllers --> HealthSvc["Simulated Health Service"]
    RiskEngine --> MongoDB[(MongoDB - 10 Collections)]
    SimEngine --> MongoDB
    RollbackSvc --> MongoDB
    HealthSvc --> MongoDB
```

---

## 6. Folder Structure

```text
DeployGuard/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── assistant/       # AssistantWidget.jsx (Gemini-ready AI Guide drawer)
│   │   │   ├── layout/          # Header.jsx, Sidebar.jsx
│   │   │   ├── routing/         # ProtectedRoute.jsx, AdminRoute.jsx
│   │   │   └── ui/              # ConfirmDialog, DataTable, EmptyState, ErrorState, LoadingState, StatusBadge, SummaryCard
│   │   ├── context/             # AuthContext.jsx, ToastContext.jsx
│   │   ├── layouts/             # DashboardLayout.jsx, PublicLayout.jsx
│   │   ├── pages/               # Landing, Login, Register, Dashboard, Projects, Configs, Risk, Simulator, History, Rollbacks, Health, Incidents, Notifications, Profile, Settings, Admin
│   │   ├── services/            # Axios client & modular API services
│   │   ├── tests/               # React Testing Library + Vitest suites
│   │   ├── utils/               # Formatters
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json              # SPA route rewrites for Vercel
│   └── package.json
├── server/
│   ├── scripts/
│   │   └── seed.js              # Sample demonstration dataset
│   ├── src/
│   │   ├── config/              # db.js, env.js
│   │   ├── controllers/         # REST route handlers
│   │   ├── middleware/          # auth, error, rateLimiter, validate
│   │   ├── models/              # 10 Mongoose schemas
│   │   ├── routes/              # Express routers
│   │   ├── services/            # riskScoringService, deploymentSimulatorService, rollbackService, healthSimulationService, notificationService
│   │   ├── tests/               # Vitest + Supertest integration & unit suites
│   │   ├── utils/               # accessControl, apiResponse, pagination
│   │   ├── validators/          # express-validator chains
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── docs/
│   └── API_DOCUMENTATION.md     # Detailed REST API contract reference
├── .env.example
├── .gitignore
├── CODE0_USAGE.md               # Code0 status & Antigravity AI assistance log
├── FINAL_SUBMISSION_CHECKLIST.md
├── README.md
└── TESTING_REPORT.md            # Executed Vitest, Supertest & RTL test report
```

---

## 7. Database Schema Overview (10 Mongoose Models)

1. **`User`**: Credentials (`bcrypt` hash with `select: false`), `role` (`Admin` | `Developer`), `jobTitle`, `preferences`, `isActive`, `lastLoginAt`.
2. **`Project`**: `name`, `description`, `repositoryUrl`, `technology`, `environment`, `configuredEnvironments` (per-env enabled/version/autoRollback state), `status`, `owner`, `sharedWith`.
3. **`DeploymentConfiguration`**: `name`, `project` ref, `version`, `environment`, `buildCommand`, `testCommand`, `requiredEnvVars` (validated uppercase names only), `healthCheckEndpoint`, `notes`, `isVerified`, `createdBy`.
4. **`RiskAssessment`**: `project` ref, `configuration` ref, `configurationSnapshot`, `score` (0–100), `category`, `policyAllowed`, `policyReason`, `issues[]`, `passedChecks[]`, `assessedBy`.
5. **`Deployment`**: `deploymentCode` (unique), `project` ref, `configuration` ref, `riskAssessment` ref, `version`, `environment`, `riskScore`, `status`, `currentStage`, `scenario`, `failureReason`, `isSimulated: true`, `startedAt`, `completedAt`, `triggeredBy`.
6. **`DeploymentStageLog`**: `deployment` ref, `stageOrder` (1–6), `stageName`, `status`, `logs[]`, `startedAt`, `completedAt`.
7. **`Rollback`**: `project` ref, `environment`, `fromDeployment` ref, `targetDeployment` ref, `fromVersion`, `toVersion`, `reason`, `status`, `isSimulated: true`, `initiatedBy`.
8. **`HealthMetric`**: `project` ref, `environment`, `cpuUtilization`, `memoryUtilization`, `uptimeSeconds`, `responseTimeMs`, `healthStatus`, `services[]`, `isSimulated: true`, `recordedAt`.
9. **`Incident`**: `title`, `description`, `project` ref, `deployment` ref, `severity`, `status`, `resolutionNotes`, `reportedBy`, `resolvedBy`, `resolvedAt`.
10. **`Notification`**: `recipient` ref, `type`, `title`, `message`, `relatedEntity`, `isRead`, `readAt`.

---

## 8. API Documentation

See the full, separate REST API specification in [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md).

All protected endpoints require `Authorization: Bearer <JWT>`.

- **Auth (`/api/auth`)**
  - `POST /api/auth/register` — Register a Developer account
  - `POST /api/auth/login` — Authenticate & receive JWT
  - `POST /api/auth/logout` — Confirm session logout
  - `GET /api/auth/me` — Get authenticated user profile
  - `PUT /api/auth/profile` — Update name, job title, and preferences
  - `PUT /api/auth/password` — Change password
  - `GET /api/auth/users` — *(Admin)* List users
  - `PATCH /api/auth/users/:id` — *(Admin)* Update role/active status
- **Dashboard (`/api/dashboard`)**
  - `GET /api/dashboard/stats` — Summary KPIs & chart aggregations (filterable)
  - `GET /api/dashboard/activity` — Latest deployments, failures, risk checks, rollbacks
- **Projects (`/api/projects`)**
  - `GET /api/projects`, `POST /api/projects`, `GET /api/projects/:id`, `PUT /api/projects/:id`, `DELETE /api/projects/:id`
- **Configurations (`/api/configurations`)**
  - `GET /api/configurations`, `POST /api/configurations`, `PUT /api/configurations/:id`, `DELETE /api/configurations/:id`
- **Risk Analysis (`/api/risk`)**
  - `POST /api/risk/analyze`, `GET /api/risk/history`, `GET /api/risk/:id`
- **Deployments (`/api/deployments`)**
  - `GET /api/deployments`, `POST /api/deployments`, `GET /api/deployments/:id`, `POST /api/deployments/:id/simulate`, `POST /api/deployments/:id/cancel`
- **Rollbacks (`/api/rollbacks`)**
  - `GET /api/rollbacks`, `GET /api/rollbacks/candidates`, `POST /api/rollbacks`
- **Health (`/api/health`)**
  - `GET /api/health/metrics`, `GET /api/health/status`, `POST /api/health/simulate`
- **Incidents (`/api/incidents`)**
  - `GET /api/incidents`, `POST /api/incidents`, `PUT /api/incidents/:id`
- **Notifications (`/api/notifications`)**
  - `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- **AI Guide Assistant (`/api/assistant`)**
  - `GET /api/assistant/status`, `POST /api/assistant/chat` (uses `GEMINI_API_KEY` when set, otherwise built-in guide fallback)

---

## 9. Installation & Environment Setup

### Prerequisites
- Node.js 18+ (tested on v25.1.0)
- MongoDB Server running locally on `127.0.0.1:27017` (or a MongoDB Atlas URI)

### 1. Install dependencies
```powershell
cd d:\AntiGravity\DeployGuard\server
npm install

cd d:\AntiGravity\DeployGuard\client
npm install
```

### 2. Configure environment files
Copy `.env.example` in both `server/` and `client/` to `.env`:

`server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/deployguard
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
# Optional: Google Gemini API key for the DeployGuard AI Guide bot
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

`client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 10. Database Seeding & Running the Application

### Seed demonstration data (local development)
Empty databases are also automatically seeded with demo accounts on server startup (`seedService.js`), or you can reset/re-seed manually anytime:
```powershell
cd d:\AntiGravity\DeployGuard\server
npm run seed
```

### Start backend and frontend in separate terminals
Terminal 1 (Backend — `http://localhost:5000`):
```powershell
cd d:\AntiGravity\DeployGuard\server
npm run dev
```

Terminal 2 (Frontend — `http://localhost:5173`):
```powershell
cd d:\AntiGravity\DeployGuard\client
npm run dev
```

---

## 11. Testing Instructions

### Backend Unit & Integration Tests (Vitest + Supertest)
Runs against `mongodb://127.0.0.1:27017/deployguard_test`:
```powershell
cd d:\AntiGravity\DeployGuard\server
npm test
```

### Frontend Component & Form Tests (Vitest + React Testing Library)
```powershell
cd d:\AntiGravity\DeployGuard\client
npm test
```

### Frontend Production Build Check
```powershell
cd d:\AntiGravity\DeployGuard\client
npm run build
```

---

## 12. Demo Account Credentials (Local Seed Only)

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@deployguard.dev` | `Admin@1234` |
| **Developer** | `alex@deployguard.dev` | `Dev@123456` |
| **Developer** | `priya@deployguard.dev` | `Dev@123456` |

*(Change or disable these accounts in any non-local environment.)*

---

## 13. Screenshots

Live screenshots captured from the seeded local application are stored in [`docs/screenshots/`](docs/screenshots/):

| View | Preview |
| --- | --- |
| **Landing Page** | ![Landing Page](docs/screenshots/01-landing.png) |
| **Login Page** | ![Login Page](docs/screenshots/02-login.png) |
| **Operations Dashboard** | ![Operations Dashboard](docs/screenshots/03-dashboard.png) |
| **Dashboard Charts** | ![Dashboard Charts](docs/screenshots/03b-dashboard-charts.png) |
| **Risk Analyzer** | ![Risk Analyzer](docs/screenshots/06-risk-analyzer.png) |
| **6-Stage Pipeline Simulator** | ![Pipeline Simulator](docs/screenshots/07-simulator.png) |
| **Atomic Rollback Manager** | ![Rollback Manager](docs/screenshots/09-rollbacks.png) |
| **Admin Management Console** | ![Admin Console](docs/screenshots/12-admin.png) |

Additional captured views in [`docs/screenshots/`](docs/screenshots/):
- [`04-projects.png`](docs/screenshots/04-projects.png) — Project Management
- [`05-configurations.png`](docs/screenshots/05-configurations.png) — Deployment Configurations & Secret Hygiene
- [`08-deployment-history.png`](docs/screenshots/08-deployment-history.png) — Paginated Deployment History
- [`10-health.png`](docs/screenshots/10-health.png) — Simulated System Health Monitoring
- [`11-incidents.png`](docs/screenshots/11-incidents.png) — Incident Management
- [`13-mobile-dashboard.png`](docs/screenshots/13-mobile-dashboard.png) — Responsive Mobile Layout (`390×844`)

---

## 14. Known Limitations

- **Educational Simulation Scope:** Pipeline execution, health telemetry, and rollback actions update MongoDB state deterministically; they do not invoke real CI/CD runners, Docker daemons, or cloud provider APIs.
- **Standalone MongoDB Fallback:** Rollback uses a MongoDB multi-document transaction (`session.withTransaction`) on replica sets and falls back to sequential atomic updates when running on a local standalone `mongod` instance without replica-set initialization.
- **Stateless JWT Logout:** Logout clears the client JWT and confirms via `/api/auth/logout`; token blocklisting (e.g., via Redis) is not implemented in this version.

---

## 15. Deployment Information (Production Preparation)

### Database (MongoDB Atlas)
1. Provision a free MongoDB Atlas cluster and create a database user with least-privilege access.
2. Copy the SRV connection string into your backend `MONGODB_URI` environment variable.

### Backend (Render / Railway / Node.js Host)
1. Set root directory to `server`, build command to `npm install`, and start command to `npm start`.
2. Configure environment variables:
   - `NODE_ENV=production`
   - `PORT=5000` (or platform-injected port)
   - `MONGODB_URI=<atlas-connection-string>`
   - `JWT_SECRET=<strong-random-64-char-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app` (supports comma-separated origins)
   - `GEMINI_API_KEY=<optional-google-gemini-api-key>` & `GEMINI_MODEL=gemini-2.5-flash` (enables live Gemini AI in the "Ask DeployGuard AI" bot)

### Frontend (Vercel)
1. Set root directory to `client`, framework preset to `Vite`, build command to `npm run build`, output directory to `dist`.
2. Configure environment variable:
   - `VITE_API_URL=https://<your-backend-host>/api`
3. [`client/vercel.json`](client/vercel.json) provides SPA rewrites so deep links (e.g., `/dashboard`, `/admin`) resolve cleanly.

---

## 16. Code0 VS Code Extension Usage Experience

> **Extension Used:** [`frigga.code0`](https://marketplace.visualstudio.com/items?itemName=frigga.code0) (`v2.3.4` in VS Code). Full log in [`CODE0_USAGE.md`](CODE0_USAGE.md).

1. **Activity 1 — Backend Gemini Network-Failure `502` Test (`server/src/tests/assistant.test.js`):**
   - **How Code0 helped:** Refactored `assistant.test.js` and added a mocked `fetch` rejection (`Network timeout`) test for `POST /api/assistant/chat`.
   - **Independently verified:** Executed `npm test` in `server/`, which exposed an `env.geminiApiKey` fallback issue when tests cleared `process.env.GEMINI_API_KEY`; updated `getGeminiConfig()` in `server/src/services/assistantService.js`.
   - **Final outcome:** All 6 tests in `assistant.test.js` pass with deterministic `guide`, `gemini`, and `502` coverage.
2. **Activity 2 — Backend Upstream `!ok` Response `502` Test (`server/src/tests/assistant.test.js`):**
   - **How Code0 helped:** Generated a mocked `status: 500` upstream Gemini response test verifying `502` error formatting.
   - **Independently verified:** Ran `npm test` and caught that `not.toContain('GEMINI_API_KEY')` clashed with the safe setup hint naming the env variable; refined it to assert the secret value (`test-gemini-key-only`) is never exposed.
   - **Final outcome:** Confirmed all 9 backend test files (28 tests) pass cleanly (`exit 0`).
3. **Activity 3 — Frontend AI Guide Rejection Alert Test (`client/src/tests/assistantWidget.test.jsx`):**
   - **How Code0 helped:** Added a React Testing Library test case for `role="alert"` error rendering when `assistantService.chat` fails.
   - **Independently verified:** Running `npm test` caught `require()` / `userEvent.setup()` issues in the Vitest ESM environment; corrected the mock to `mockRejectedValueOnce` with `waitFor`, and added `Escape`-key close and auto-focus to `AssistantWidget.jsx`.
   - **Final outcome:** All 7 frontend test files (12 tests) and `npm run build` (`2,114` modules) pass.

---

## 17. Future Improvements

- Real-time WebSocket / Server-Sent Events (SSE) streaming for live pipeline stage transitions.
- GitHub Actions / GitLab CI webhook ingestion for real pipeline telemetry alongside simulations.
- Team invitation workflow with granular read/deploy/admin permissions per project.
- Exportable PDF/JSON release readiness & risk audit reports.

---

## 18. Related Project Documents

- **Testing Report:** [`TESTING_REPORT.md`](TESTING_REPORT.md)
- **Code0 & AI Assistance Log:** [`CODE0_USAGE.md`](CODE0_USAGE.md)
- **Final Submission Checklist:** [`FINAL_SUBMISSION_CHECKLIST.md`](FINAL_SUBMISSION_CHECKLIST.md)
- **REST API Reference:** [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md)
