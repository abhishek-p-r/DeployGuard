# DeployGuard — Testing Report

**Execution Date:** December 17, 2026  
**Test Frameworks:** Vitest v3.2.7, Supertest v7.0.0, React Testing Library v16.2.0, `jsdom` v26.0.0, Vite v6.4.6  
**Database (Backend Integration Tests):** Local MongoDB (`mongodb://127.0.0.1:27017/deployguard_test`)

---

## 1. Execution Summary

| Suite | Command | Test Files | Total Tests | Passed | Failed | Exit Code |
| --- | --- | --- | --- | --- | --- | --- |
| **Backend (`server`)** | `npm test` (`vitest run`) | 9 | 30 | 30 | 0 | `0` |
| **Frontend (`client`)** | `npm test` (`vitest run`) | 7 | 14 | 14 | 0 | `0` |
| **Frontend Production Build** | `npm run build` (`vite build`) | — | 2,114 modules | Built | 0 | `0` |

> **Note:** Cloud-hosted production URL verification and live multi-device responsive manual QA against a deployed Vercel/Atlas environment are marked `NOT RUN` below because live cloud deployment has not been executed yet.

---

## 2. Detailed Test Cases

### A. Backend API, Business Logic & Database Tests (`server/src/tests/`)

| Test Case ID | Feature | Test Scenario | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- | --- |
| **BE-AUTH-01** | User Registration & Password Hashing | `POST /api/auth/register` with `role: "Admin"` in payload | Creates `Developer` account (ignores elevated role), hashes password with bcrypt (`$2...`), returns `201` + JWT without `password` field | Returned `201`, role forced to `Developer`, bcrypt hash verified in MongoDB | **PASS** |
| **BE-AUTH-02** | Duplicate Email Prevention | `POST /api/auth/register` with an existing email | Rejects duplicate registration with HTTP `409` | Returned `409` (`success: false`) | **PASS** |
| **BE-AUTH-03** | Login & Invalid Password | `POST /api/auth/login` with valid vs. incorrect password | Valid credentials return `200` + JWT; wrong password returns `401` | Valid returned `200` + JWT; wrong password returned `401` | **PASS** |
| **BE-AUTH-04** | Protected Route JWT Guard | `GET /api/auth/me` with missing, invalid, and valid Bearer JWT | Missing/invalid tokens return `401`; valid JWT returns `200` + user profile | Missing/invalid returned `401`; valid returned `200` with user email | **PASS** |
| **BE-AUTH-05** | Admin RBAC (List Users) | `GET /api/auth/users` as `Developer` vs. `Admin` | Developer receives `403`; Admin receives `200` with user list | Developer received `403`; Admin received `200` with 2 users | **PASS** |
| **BE-AUTH-06** | Admin User Management & Validation | `PATCH /api/auth/users/:id` by Developer (`403`), invalid MongoID (`400`), valid role/active update (`200`), login check (`403`), and self-deactivation (`400`) | Enforces Admin role, validates ObjectId, blocks deactivated user login, prevents Admin self-deactivation | All 5 assertions matched (`403`, `400`, `200`, `403`, `400`) | **PASS** |
| **BE-DASH-01** | Dashboard Aggregations & Scoping | `GET /api/dashboard/stats` and `GET /api/dashboard/activity` with owned + foreign projects | Returns counts and recent feeds scoped strictly to accessible projects | Returned exact counts (`totalProjects: 1`, `totalDeployments: 2`, `successful: 1`, `failed: 1`, `highRisk: 1`) | **PASS** |
| **BE-PROJ-01** | Project CRUD & Ownership Isolation | Create project (`201`), unauthorized `GET`/`DELETE` by second developer (`403`), owner `PUT` (`200`), owner `DELETE` (`200`) | Enforces ownership checks and deletes owned project cleanly | Unauthorized requests returned `403`; owner CRUD returned `201`/`200` | **PASS** |
| **BE-CFG-01** | Configuration Secret Hygiene | `POST /api/configurations` with `JWT_SECRET=supersecret123` vs. `['PORT', 'MONGODB_URI', 'JWT_SECRET']` | Rejects `KEY=value` secret pairs (`400`) and persists variable-name-only list (`201`) | `JWT_SECRET=supersecret123` returned `400`; variable names returned `201` | **PASS** |
| **BE-RISK-01** | Risk Engine (Low Risk) | Unit test `evaluateDeploymentRisk()` with verified SemVer Production config | Deterministic score `0`, `Low Risk`, `policyAllowed: true`, `0` issues, `8` passed checks | Score `0`, `Low Risk`, `policyAllowed: true`, `8` passed checks | **PASS** |
| **BE-RISK-02** | Risk Engine (Critical Risk) | Unit test `evaluateDeploymentRisk()` with missing Production tests & invalid SemVer | Deterministic score `100`, `Critical Risk`, `policyAllowed: false`, flags `PROD_WITHOUT_TESTS` & `INVALID_SEMVER` | Score `100`, `Critical Risk`, `policyAllowed: false`, both rules flagged | **PASS** |
| **BE-RISK-03** | Risk Category Thresholds | Unit test `categorizeRiskScore()` at boundaries `0, 24, 25, 49, 50, 74, 75, 100` | Exact mapping to Low, Moderate, High, Critical tiers | All 8 boundary assertions passed | **PASS** |
| **BE-RISK-04** | Risk API & Critical Notification | `POST /api/risk/analyze`, `GET /api/risk/history`, `GET /api/risk/:id`, `GET /api/notifications` | Persists assessment (`201`), retrieves detail (`200`), emits `critical_risk` notification | Returned `201`/`200` and created `critical_risk` notification | **PASS** |
| **BE-DEP-01** | 6-Stage Successful Pipeline | `POST /api/deployments` + `POST /api/deployments/:id/simulate` (`success`) | Completes all 6 stages (`Successful`) and updates `Project.configuredEnvironments` version | Returned `200`, 6 `Successful` stage logs, `Production` version updated to `1.0.0` | **PASS** |
| **BE-DEP-02** | Pipeline Failure & Auto Incident | Simulate `test_failure` scenario, check `GET /api/incidents`, then `PUT /api/incidents/:id` | Fails stage 3 (`Failed`), skips later stages (`Skipped`), auto-creates `Critical` incident, resolves with `resolvedAt` | Stage 3 `Failed`, Stage 4 `Skipped`, incident auto-created and resolved | **PASS** |
| **BE-DEP-03** | Pipeline Cancellation | `POST /api/deployments/:id/cancel` on queued deployment | Transitions status to `Cancelled` (`200`) | Returned `200` with status `Cancelled` | **PASS** |
| **BE-RB-01** | Rollback Validation & History Preservation | Attempt rollback to `Failed` deployment (`400`), then rollback to `Successful` v1.0.0 (`201`) | Blocks rollback to failed release; executes valid rollback while keeping both deployment records | Failed target returned `400`; valid rollback returned `201`; deployment count stayed `2` | **PASS** |
| **BE-HLTH-01** | Health Simulation & Notifications | `POST /api/health/simulate` (`spike`), `GET /api/health/status`, `GET /api/health/metrics`, `PATCH /api/notifications/read-all` | Records simulated telemetry (`isSimulated: true`), returns metrics, marks notifications read (`unreadCount: 0`) | Returned `201`/`200` with `isSimulated: true`, `unreadCount` reset to `0` | **PASS** |
| **BE-DB-01** | Database Connection Failure | Unit test `connectDB()` when `mongoose.connect` fails with `ECONNREFUSED` | Propagates database connection error cleanly without silent hang | Rejected with `ECONNREFUSED` error | **PASS** |
| **BE-HLTH-02** | Render Root Endpoint (`GET /`) | `GET /` on Express app | Returns HTTP `200` with `{ success: true, message, environment }` | Returned `200` with expected JSON payload | **PASS** |
| **BE-HLTH-03** | Render Health Check (`GET /health`) | `GET /health` on Express app | Returns HTTP `200` with `{ success: true, message: "DeployGuard server is healthy" }` | Returned `200` with expected JSON payload | **PASS** |
| **BE-404-01** | Unknown Route Handling | `GET /this-route-does-not-exist` | Preserves `404` JSON error handler | Returned `404` (`success: false`, `Route not found`) | **PASS** |
| **BE-AI-01** | Assistant Status (Unconfigured) | `GET /api/assistant/status` without `GEMINI_API_KEY` | Returns `200` with `{ configured: false, mode: 'guide' }` | Returned `200` with `configured: false`, `mode: 'guide'` | **PASS** |
| **BE-AI-02** | Assistant Validation | `POST /api/assistant/chat` with whitespace-only `message` | Rejects empty prompt with HTTP `400` | Returned `400` (`success: false`) | **PASS** |
| **BE-AI-03** | Assistant Built-in Guide Fallback | `POST /api/assistant/chat` without `GEMINI_API_KEY` | Returns `200` with grounded `guide` explanation | Returned `200` with `mode: 'guide'` and 8-rule explanation | **PASS** |
| **BE-AI-04** | Assistant Live Gemini Integration | `POST /api/assistant/chat` with `GEMINI_API_KEY` and mocked `fetch` | Calls Gemini REST endpoint with `x-goog-api-key` header and returns `mode: 'gemini'` | Verified `x-goog-api-key` header, `200` response, and `mode: 'gemini'` | **PASS** |
| **BE-AI-05** | Assistant Network Failure Handling | `POST /api/assistant/chat` when mocked `fetch` rejects (`Network timeout`) | Returns HTTP `502` with clear message and zero secret exposure | Returned `502` (`Unable to reach Gemini API`) without secret leakage | **PASS** |
| **BE-AI-06** | Assistant Upstream `!ok` Handling | `POST /api/assistant/chat` when mocked Gemini API returns `500` (`!ok`) | Returns HTTP `502` with sanitized upstream error and zero secret exposure | Returned `502` (`Gemini API error`) without leaking API key | **PASS** |

---

### B. Frontend Component, Form & Build Tests (`client/src/tests/` & Vite)

| Test Case ID | Feature | Test Scenario | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- | --- |
| **FE-AUTH-01** | Login Validation & API Error | Submit empty login form, then submit invalid credentials | Shows client validation alert first, then displays API `Invalid email or password.` alert | Both `role="alert"` messages rendered accurately | **PASS** |
| **FE-AUTH-02** | Registration Form | Fill name, email, password, confirm password and submit | Calls `authService.register` with trimmed form values | `authService.register` called with expected payload | **PASS** |
| **FE-DASH-01** | Dashboard Stats Rendering | Render `DashboardPage` with mocked API stats & charts | Displays summary metrics (`Total Projects`, `12`, `9`) after loading | Metrics rendered cleanly | **PASS** |
| **FE-DASH-02** | Dashboard Empty State | Render `DashboardPage` with zero projects/deployments | Displays empty state guidance | Rendered `No deployment activity recorded yet` | **PASS** |
| **FE-DASH-03** | Dashboard Error State | Render `DashboardPage` when API rejects | Displays `ErrorState` alert with retry action | Rendered `role="alert"` containing `Database unreachable` | **PASS** |
| **FE-PROJ-01** | Project Creation Modal | Render `ProjectsPage`, open modal, fill project fields, submit | Calls `projectService.create` and renders created `Payments API` card | Project card rendered after submission | **PASS** |
| **FE-RISK-01** | Risk Analyzer UI | Render `RiskAnalyzerPage` and trigger deterministic risk analysis | Displays score `65`, issue title, and recommended action | Score `65`, issue, and action rendered | **PASS** |
| **FE-DEP-01** | Deployment History Table | Render `DeploymentHistoryPage` with paginated records | Displays deployment codes and `Successful`/`Failed` badges in table | Both codes and statuses rendered inside table | **PASS** |
| **FE-DEP-02** | Deployment History Error State | Render `DeploymentHistoryPage` when API rejects | Displays `ErrorState` alert | Rendered `role="alert"` with `Network error` | **PASS** |
| **FE-ADMIN-01** | Admin Management UI | Render `AdminPage`, click `Make Admin`, confirm in dialog | Calls `authService.updateUserByAdmin('dev-2', { role: 'Admin' })` | Confirmed dialog opened and API invoked with expected arguments | **PASS** |
| **FE-AI-01** | AI Guide Assistant Widget | Render `AssistantWidget`, open drawer, submit risk score question | Displays Gemini status badge, calls `assistantService.chat`, renders reply | Status badge and mocked Gemini reply rendered cleanly | **PASS** |
| **FE-AI-02** | AI Guide Error Banner | Render `AssistantWidget`, reject `assistantService.chat`, submit question | Displays `role="alert"` error message from API | Rendered `role="alert"` with `Unable to reach Gemini API` | **PASS** |
| **FE-AI-03** | AI Guide UX & Lists | Expand `AssistantWidget`, click quick prompt, press `Escape` | Expands panel, renders numbered/bulleted lists cleanly, and closes on `Escape` | Lists rendered and drawer closed on `Escape` | **PASS** |
| **FE-BUILD-01** | Production Bundle Build | Run `npm run build` (`vite build`) in `client/` | Compiles all React, Tailwind, and Recharts modules without errors | Built `dist/index.html` and hashed assets in `19.00s` (`exit 0`) | **PASS** |

---

### C. Manual / Environment-Dependent Checks

| Test Case ID | Feature | Test Scenario | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- | --- |
| **E2E-DEP-01** | Production Cloud Deployment | Deploy `client` to Vercel and `server` to Node host with MongoDB Atlas, then test live endpoints | Public URL loads UI, signs in, and reads/writes Atlas | Not deployed to external cloud hosting in this local workspace | **NOT RUN** |
| **E2E-RESP-01** | Live Browser & Mobile Viewport QA | Seed MongoDB, launch Express + Vite servers locally, sign in via UI, run Risk Analyzer & Simulator, and inspect desktop (`1440×950`) and mobile (`390×844`) views | All pages load live MongoDB data, charts render cleanly, and mobile layout adapts without overflow | Verified across 14 captured screenshots in `docs/screenshots/` (`01-landing.png` through `13-mobile-dashboard.png`) with zero broken renders | **PASS** |
