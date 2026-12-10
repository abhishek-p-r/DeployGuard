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

- **JWT & RBAC Authentication:** Registration, login, logout, profile & settings updates, bcrypt password hashing, rate-limited auth endpoints, and `Admin` vs. `Developer` role/ownership isolation.
- **Operations Dashboard:** Database-driven summary cards, 4 Recharts visualizations (success vs. failure, activity over time, risk distribution, project-wise stats), recent activity feeds, and interactive filters (date range, project, status, risk level).
- **Project & Configuration Management:** Full CRUD for projects, per-environment settings (`Development`, `Testing`, `Staging`, `Production`), and deployment configurations that enforce **variable names only** (explicitly rejecting `KEY=value` secret pairs).
- **Smart Deployment Risk Analyzer:** Rule-based scoring engine evaluating 8 deterministic checks with severity badges, point breakdowns, "why it matters" explanations, recommended actions, and policy gate status.
- **Deployment Pipeline Simulator:** 6-stage backend-controlled pipeline (`Configuration validation`, `Build simulation`, `Test simulation`, `Security/configuration checks`, `Deployment simulation`, `Health-check simulation`) with deterministic success/failure scenarios and cancellation support.
- **Deployment History:** Searchable, filterable, sortable, and backend-paginated release archive with full stage log inspection.
- **Rollback Management:** Lists previously `Successful` deployments per project/environment, enforces safety validation, records rollback reasons, updates active version, and preserves all historical deployment records.
- **System Health Monitoring (Simulated):** Simulated CPU, memory, uptime, response latency, and per-service health charts stored in MongoDB with interactive normal/load-spike simulation triggers.
- **Incident Management:** Automatic incident creation on simulated deployment failure plus manual reporting, status transitions (`Open` -> `Investigating` -> `Resolved` -> `Closed`), and resolution notes.
- **In-App Notifications:** Persistent read/unread alerts for deployments, critical risks, rollbacks, and incidents.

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
│   │   │   ├── layout/          # Header.jsx, Sidebar.jsx
│   │   │   ├── routing/         # ProtectedRoute.jsx
│   │   │   └── ui/              # ConfirmDialog, DataTable, EmptyState, ErrorState, LoadingState, StatusBadge, SummaryCard
│   │   ├── context/             # AuthContext.jsx, ToastContext.jsx
│   │   ├── layouts/             # DashboardLayout.jsx, PublicLayout.jsx
│   │   ├── pages/               # Landing, Login, Register, Dashboard, Projects, Configs, Risk, Simulator, History, Rollbacks, Health, Incidents, Notifications, Profile, Settings
│   │   ├── services/            # Axios client & modular API services
│   │   ├── tests/               # React Testing Library + Vitest suites
│   │   ├── utils/               # Formatters
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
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
├── .env.example
├── .gitignore
└── README.md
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
```

`client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 10. Database Seeding & Running the Application

### Seed demonstration data (local development)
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

To capture screenshots of the live UI after starting both servers and running `npm run seed`:
1. Open `http://localhost:5173` and sign in as `alex@deployguard.dev`.
2. Capture views of `/dashboard`, `/risk-analyzer`, `/simulator`, `/rollbacks`, `/health`, and `/incidents` and save them under `docs/screenshots/`.

---

## 14. Known Limitations

- **Educational Simulation Scope:** Pipeline execution, health telemetry, and rollback actions update MongoDB state deterministically; they do not invoke real CI/CD runners, Docker daemons, or cloud provider APIs.
- **Standalone MongoDB Fallback:** Rollback uses a MongoDB multi-document transaction (`session.withTransaction`) on replica sets and falls back to sequential atomic updates when running on a local standalone `mongod` instance without replica-set initialization.
- **Stateless JWT Logout:** Logout clears the client JWT and confirms via `/api/auth/logout`; token blocklisting (e.g., via Redis) is not implemented in this version.

---

## 15. Future Improvements

- Real-time WebSocket / Server-Sent Events (SSE) streaming for live pipeline stage transitions.
- GitHub Actions / GitLab CI webhook ingestion for real pipeline telemetry alongside simulations.
- Team invitation workflow with granular read/deploy/admin permissions per project.
- Exportable PDF/JSON release readiness & risk audit reports.

---

## 16. AI-Assisted Development Experience

*(Note: This codebase was built with Antigravity AI assistance rather than the Code0 VS Code extension; below are 4 actual engineering activities performed and verified during this session.)*

1. **Secret-Hygiene Enforcement on Deployment Configurations**
   - **Task:** Ensure developers declare required environment variables without ever storing plain-text secret values.
   - **AI Assistance:** Designed regex + assignment-operator (`=`) validation in both the Mongoose schema (`DeploymentConfiguration.js`) and `express-validator` (`configValidators.js`), plus UI hints.
   - **Independent Review:** Verified that rejecting `KEY=value` inputs works at both validator and schema layers.
   - **Testing & Result:** Confirmed in `projectsAndConfigs.test.js` that `JWT_SECRET=supersecret123` returns HTTP `400` while uppercase variable names (`PORT`, `MONGODB_URI`, `JWT_SECRET`) persist cleanly.

2. **Deterministic 8-Rule Risk Scoring Engine**
   - **Task:** Build an explainable risk analyzer scoring 0–100 with zero random values.
   - **AI Assistance:** Implemented `riskScoringService.js` with pure rule definitions, severity weights, "why it matters" descriptions, and policy gate evaluations.
   - **Independent Review:** Audited point summation, `Math.min(100, ...)` clamping, and category thresholds (`0–24`, `25–49`, `50–74`, `75–100`).
   - **Testing & Result:** Verified via unit and API tests in `riskScoring.test.js` (verified config = `0 / Low Risk`, missing Production tests + invalid SemVer = `100 / Critical Risk` + `critical_risk` notification).

3. **Parallel Test Isolation & Node v25 jsdom Shim**
   - **Task:** Fix `401` race conditions in backend integration tests and `localStorage.clear` failures in frontend tests on Node v25.
   - **AI Assistance:** Identified cross-file `User.deleteMany({})` collisions in parallel Vitest runs (`server/vitest.config.js` -> `fileParallelism: false`) and Node v25's stubbed `localStorage` global (`client/src/tests/setup.js` in-memory `Storage` polyfill).
   - **Independent Review:** Verified each test file cleans its own collections cleanly without masking real auth failures.
   - **Testing & Result:** All backend and frontend Vitest suites passed reliably after the fix.

4. **Atomic Rollback Safety Validation**
   - **Task:** Prevent rolling back to failed releases while preserving deployment history on both Atlas replica sets and local standalone MongoDB.
   - **AI Assistance:** Built `rollbackService.js` to validate `targetDeployment.status === 'Successful'`, match project/environment, and wrap writes in a MongoDB transaction with a targeted standalone-mode fallback.
   - **Independent Review:** Verified failed deployments cannot be targeted (`400`) and historical deployment documents remain untouched.
   - **Testing & Result:** Confirmed in `rollbacksAndHealth.test.js` that invalid rollbacks are rejected and valid rollbacks update `Project.configuredEnvironments` while preserving all deployment records.
