# Code0 & AI-Assisted Development Documentation

## 1. Code0 VS Code Extension Usage Status

**Code0 VS Code Extension Used:** **Yes (`frigga.code0` v2.3.4 in VS Code)**  
**Code0 Required Activities Status:** **Completed**

Below are three genuine development and testing activities performed using **Code0** (`frigga.code0`) in VS Code, along with what was independently verified via `vitest` and what was refined after verification.

### Code0 Activity 1: Backend Gemini Network-Timeout `502` Error Test
- **Task Performed:** Add a Supertest + Vitest error-handling test in `server/src/tests/assistant.test.js` verifying `POST /api/assistant/chat` returns HTTP `502` with a clear non-secret message when `fetch` rejects.
- **How Code0 Helped:** Refactored `server/src/tests/assistant.test.js` with module header documentation and generated the `Network timeout` mock-fetch failure test case inside a dedicated `error handling` suite.
- **Independently Verified:** Ran `npm test` in `server/` (`vitest run`). Verification caught that `assistantService.js` fell back to `env.geminiApiKey` when `delete process.env.GEMINI_API_KEY` ran in tests, causing `guide`-mode tests to fail; updated `getGeminiConfig()` in `server/src/services/assistantService.js` to read `process.env.GEMINI_API_KEY` directly.
- **Final Outcome:** Verified HTTP `502` (`Unable to reach Gemini API`) passes consistently alongside all `guide` and `gemini` test cases.

### Code0 Activity 2: Backend Gemini Non-OK Upstream Response `502` Test
- **Task Performed:** Add a backend integration test verifying `POST /api/assistant/chat` returns HTTP `502` without leaking API key secrets when the upstream Gemini API returns a non-OK (`500`) status.
- **How Code0 Helped:** Scaffolded the mocked `!ok` `fetch` response test in `server/src/tests/assistant.test.js` checking HTTP status `502`, `success: false`, and error message matching.
- **Independently Verified:** Running `npm test` flagged an over-strict assertion (`not.toContain('GEMINI_API_KEY')`) because the helpful error hint intentionally names the environment variable (`Please verify GEMINI_API_KEY and GEMINI_MODEL in server/.env.`). Adjusted the assertion to verify the secret value (`test-gemini-key-only`) is never leaked.
- **Final Outcome:** All 6 tests in `assistant.test.js` and all 28 tests across 9 backend test files pass (`exit 0`).

### Code0 Activity 3: Frontend AI Guide Error-Banner Test & Accessibility Verification
- **Task Performed:** Add a React Testing Library test in `client/src/tests/assistantWidget.test.jsx` verifying `AssistantWidget` renders a `role="alert"` error banner when `assistantService.chat` rejects.
- **How Code0 Helped:** Generated the initial rejection test structure and assertion expectations for `AssistantWidget` error rendering.
- **Independently Verified:** Ran `npm test` in `client/`, which caught ESM/Vitest incompatibility (`require('../services/assistantService')`, missing `userEvent.setup()`, and checking `role="alert"` prior to form submission). Refactored the test to use `assistantService.chat.mockRejectedValueOnce(...)` and post-submit `waitFor`, and added `Escape`-key close and auto-focus handling to `AssistantWidget.jsx`.
- **Final Outcome:** Both tests in `assistantWidget.test.jsx`, all 12 tests across 7 frontend test files, and `npm run build` (`2,114` modules) pass cleanly.

---

## 2. Antigravity AI Development Assistance (Documented Separately)

All AI-assisted engineering support on this repository was performed using **Google Antigravity** (AI coding assistant). Below are five genuine engineering activities carried out and independently verified on the actual codebase.

### Activity 1: Secret-Hygiene Validation in Deployment Configurations
- **Task Performed:** Prevent developers from accidentally storing plain-text secret values (e.g., `JWT_SECRET=supersecret123`) inside `DeploymentConfiguration.requiredEnvVars`.
- **How Antigravity Assisted:** Suggested dual-layer validation combining `express-validator` rules (`server/src/validators/configValidators.js`) with a Mongoose array validator (`server/src/models/DeploymentConfiguration.js`) and client-side pre-submit checks (`client/src/pages/ConfigurationsPage.jsx`).
- **Solution Implemented:** Enforced uppercase environment variable names matching `/^[A-Z][A-Z0-9_]*$/` and explicitly rejected any entry containing `=` with HTTP `400` and a clear error message.
- **Independent Verification:** Reviewed the validator regex and Mongoose schema hooks directly.
- **Testing Performed:** Executed `server/src/tests/projectsAndConfigs.test.js` (`creates configurations and rejects secret key=value pairs in requiredEnvVars`).
- **Final Outcome:** Verified `JWT_SECRET=supersecret123` returns HTTP `400`, while `['PORT', 'MONGODB_URI', 'JWT_SECRET']` persists cleanly.

### Activity 2: Deterministic 8-Rule Deployment Risk Scoring Engine
- **Task Performed:** Implement an explainable, zero-randomness risk analyzer scoring deployment configurations from `0` to `100`.
- **How Antigravity Assisted:** Structured `server/src/services/riskScoringService.js` as a pure rule table (`RISK_RULES`) with `severity`, `points`, `whyItMatters`, and `recommendedAction`, plus threshold categorization (`0–24` Low, `25–49` Moderate, `50–74` High, `75–100` Critical).
- **Solution Implemented:** Evaluated all 8 rules deterministically, clamped total score with `Math.min(100, Math.max(0, rawPoints))`, enforced user-configurable `policyMaxScore`, and triggered persistent `critical_risk` notifications when `score >= 75`.
- **Independent Verification:** Audited every rule predicate, weight summation, and category boundary in `riskScoringService.js` and `riskController.js`.
- **Testing Performed:** Executed unit and integration tests in `server/src/tests/riskScoring.test.js` and UI tests in `client/src/tests/riskAnalyzerPage.test.jsx`.
- **Final Outcome:** Confirmed identical inputs always produce identical scores, explanations, policy gate decisions, and notifications.

### Activity 3: Atomic Simulated Rollback with Standalone MongoDB Fallback
- **Task Performed:** Allow safe simulated rollbacks strictly to previously `Successful` deployments in the same project and environment without deleting deployment history.
- **How Antigravity Assisted:** Built `server/src/services/rollbackService.js` using `mongoose.startSession()` + `session.withTransaction()` with a targeted fallback when running against a local standalone `mongod` instance (which throws error code `20` / `IllegalOperation` on transactions).
- **Solution Implemented:** Validated `targetDeployment.status === 'Successful'` and environment equality (`400` otherwise), recorded a `Rollback` audit document, updated `Project.configuredEnvironments`, and kept all `Deployment` records untouched.
- **Independent Verification:** Reviewed error handling so only replica-set unavailability triggers the non-transactional sequential fallback while real validation/DB errors still throw.
- **Testing Performed:** Executed `server/src/tests/rollbacksAndHealth.test.js`.
- **Final Outcome:** Confirmed rollbacks to failed deployments return HTTP `400` and valid rollbacks update active versions while preserving deployment history.

### Activity 4: Dedicated Admin Management Module & RBAC Enforcement
- **Task Performed:** Separate User Management into a dedicated Admin-only page (`/admin`) protected at both API and UI routing layers.
- **How Antigravity Assisted:** Added `updateUserByAdminValidator` (`server/src/validators/authValidators.js`), `AdminRoute.jsx` (`client/src/components/routing/AdminRoute.jsx`), `AdminPage.jsx` (`client/src/pages/AdminPage.jsx`), and conditional Admin sidebar navigation (`client/src/components/layout/Sidebar.jsx`).
- **Solution Implemented:** Enabled Admins to search/filter users, promote/demote roles (`Admin` / `Developer`), and activate/deactivate accounts via confirmation dialogs while blocking self-deactivation (`400`) and Developer access (`403`).
- **Independent Verification:** Checked `authRoutes.js`, `authController.js`, `AdminRoute.jsx`, and `App.jsx` route definitions.
- **Testing Performed:** Executed expanded tests in `server/src/tests/auth.test.js` and `client/src/tests/adminPage.test.jsx`.
- **Final Outcome:** Verified Admin RBAC, invalid MongoID rejection (`400`), deactivated login blocking (`403`), and self-deactivation protection (`400`).

### Activity 5: Test Isolation & Node v25 jsdom Environment Compatibility
- **Task Performed:** Eliminate cross-file `401` race conditions in backend Vitest runs and `localStorage.clear` failures in frontend jsdom tests under Node v25.
- **How Antigravity Assisted:** Configured `fileParallelism: false` in `server/vitest.config.js` so suites sharing `deployguard_test` execute sequentially, and added an in-memory `Storage` polyfill in `client/src/tests/setup.js` when `window.localStorage.clear` is missing.
- **Independent Verification:** Inspected test `beforeEach`/`afterAll` cleanup hooks and verified real auth errors still fail tests as expected.
- **Testing Performed:** Ran both `server` (`npm test`) and `client` (`npm test`) Vitest suites end-to-end.
- **Final Outcome:** All backend and frontend test suites execute deterministically with 100% pass rates.
