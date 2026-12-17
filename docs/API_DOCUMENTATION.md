# DeployGuard REST API Documentation

Base URL (Local): `http://localhost:5000/api`  
Content-Type: `application/json`  
Authentication: Bearer JWT (`Authorization: Bearer <token>`) for all protected routes.

---

## Standard Response Envelope

### Success Response
```json
{
  "success": true,
  "message": "Operation completed.",
  "data": {},
  "meta": {
    "total": 25,
    "page": 1,
    "limit": 10,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```
*(The `meta` object is included on paginated list endpoints.)*

### Error Response
```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email address"
    }
  ]
}
```

---

## 1. System Health Ping

- **GET `/api/ping`** *(Public)*
  - Returns API liveness status, current `environment`, and ISO `timestamp`.

---

## 2. Authentication & Admin User Management (`/api/auth`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public (Rate-limited) | Register a `Developer` account (`name`, `email`, `password`, optional `jobTitle`). Public registration ignores any supplied `role`. |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticate with `email` and `password`; returns `{ token, user }`. Rejects inactive accounts (`403`). |
| `POST` | `/api/auth/logout` | Protected | Confirms session sign-out (`200`). |
| `GET` | `/api/auth/me` | Protected | Returns the currently authenticated user profile. |
| `PUT` | `/api/auth/profile` | Protected | Updates `name`, `jobTitle`, and `preferences` (`notificationsEnabled`, `riskThreshold` 0–100, `compactView`). |
| `PUT` | `/api/auth/password` | Protected | Verifies `currentPassword` and updates to `newPassword` (min 8 chars). |
| `GET` | `/api/auth/users` | Protected (`Admin`) | Paginated user list with optional `role` and `search` query params. |
| `PATCH` | `/api/auth/users/:id` | Protected (`Admin`) | Updates user `role` (`Admin` \| `Developer`) and/or `isActive` (`boolean`). Blocks self-deactivation (`400`). |

---

## 3. Operations Dashboard (`/api/dashboard`)

| Method | Endpoint | Auth / Role | Query Parameters | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/dashboard/stats` | Protected | `startDate`, `endDate`, `projectId`, `status`, `riskLevel` | Returns scoped KPI summary counts and 4 chart aggregations (`successVsFailure`, `activityOverTime`, `riskDistribution`, `projectStats`). |
| `GET` | `/api/dashboard/activity` | Protected | `startDate`, `endDate`, `projectId`, `status`, `riskLevel` | Returns latest 5 deployments, failed deployments, risk assessments, and rollbacks. |

---

## 4. Projects (`/api/projects`)

Ownership & RBAC: Developers only see/access projects where they are `owner` or in `sharedWith`. Only the project `owner` or an `Admin` can update or delete a project.

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/projects` | Protected | Paginated project list. Supports `search`, `environment`, `status`, `page`, `limit`. |
| `POST` | `/api/projects` | Protected | Create project (`name`, `description`, `technology`, optional `repositoryUrl`, `environment`, `status`). |
| `GET` | `/api/projects/:id` | Protected | Get project details plus recent configurations, deployments, and risk assessments. |
| `PUT` | `/api/projects/:id` | Protected (Owner / Admin) | Update project metadata or `configuredEnvironments` flags. |
| `DELETE` | `/api/projects/:id` | Protected (Owner / Admin) | Delete project and cascade-delete associated configurations, deployments, stage logs, assessments, rollbacks, incidents, and health metrics. |

---

## 5. Deployment Configurations (`/api/configurations`)

Security rule: `requiredEnvVars` accepts **uppercase variable names only** (matching `/^[A-Z][A-Z0-9_]*$/`). Any string containing `=` is rejected with HTTP `400`.

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/configurations` | Protected | Paginated configurations scoped to accessible projects. Supports `projectId`, `environment`, `search`, `page`, `limit`. |
| `POST` | `/api/configurations` | Protected | Create configuration (`name`, `project`, `version`, `environment`, `buildCommand`, `testCommand`, `requiredEnvVars[]`, `healthCheckEndpoint`, `notes`, `isVerified`). |
| `PUT` | `/api/configurations/:id` | Protected | Update configuration fields. |
| `DELETE` | `/api/configurations/:id` | Protected | Delete configuration. |

---

## 6. Smart Risk Analyzer (`/api/risk`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/risk/analyze` | Protected | Deterministically evaluates 8 risk rules on a saved configuration (`configurationId`) or inline parameters and persists a `RiskAssessment`. Emits a `critical_risk` notification if `score >= 75`. |
| `GET` | `/api/risk/history` | Protected | Paginated risk assessment history (`projectId`, `category`, `page`, `limit`). |
| `GET` | `/api/risk/:id` | Protected | Full risk assessment breakdown (`score`, `category`, `policyAllowed`, `policyReason`, `issues[]`, `passedChecks[]`). |

---

## 7. Deployment Simulator & History (`/api/deployments`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/deployments` | Protected | Paginated deployment history (`search`, `projectId`, `environment`, `status`, `sortBy`, `sortOrder`, `page`, `limit`). |
| `POST` | `/api/deployments` | Protected | Queue a simulated deployment (`projectId`, optional `configurationId`, `version`, `environment`, `scenario`: `success` \| `validation_failure` \| `test_failure` \| `healthcheck_failure`) and initialize 6 `Pending` stage logs. |
| `GET` | `/api/deployments/:id` | Protected | Retrieve deployment details, ordered 6 `stageLogs`, and linked `incidents`. |
| `POST` | `/api/deployments/:id/simulate` | Protected | Execute the 6-stage deterministic simulation (`Configuration validation` -> `Build simulation` -> `Test simulation` -> `Security/configuration checks` -> `Deployment simulation` -> `Health-check simulation`). Auto-creates an `Incident` and `HealthMetric` on failure; updates `Project.configuredEnvironments` on success. |
| `POST` | `/api/deployments/:id/cancel` | Protected | Cancel a `Pending` or `Running` simulated deployment and mark remaining stages `Cancelled`. |

---

## 8. Rollback Management (`/api/rollbacks`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/rollbacks` | Protected | Paginated simulated rollback history (`projectId`, `environment`, `page`, `limit`). |
| `GET` | `/api/rollbacks/candidates` | Protected | List eligible `Successful` deployments (`projectId`, `environment`). |
| `POST` | `/api/rollbacks` | Protected | Execute a simulated rollback (`projectId`, `environment`, `targetDeploymentId`, `reason`). Rejects non-`Successful` targets or environment mismatches (`400`). Preserves all historical deployment documents. |

---

## 9. System Health Monitoring (Simulated) (`/api/health`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health/metrics` | Protected | Retrieve time-series simulated CPU, memory, uptime, and latency records (`projectId`, `environment`, `limit`). |
| `GET` | `/api/health/status` | Protected | Retrieve the latest simulated health snapshot and per-service status list. |
| `POST` | `/api/health/simulate` | Protected | Record a simulated health telemetry sample (`projectId`, `environment`, `mode`: `healthy` \| `spike`). |

---

## 10. Incident Management (`/api/incidents`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/incidents` | Protected | Paginated incidents (`projectId`, `status`, `severity`, `page`, `limit`). |
| `POST` | `/api/incidents` | Protected | Manually report an incident (`projectId`, optional `deploymentId`, `title`, `description`, `severity`). |
| `PUT` | `/api/incidents/:id` | Protected | Update `status` (`Open` \| `Investigating` \| `Resolved` \| `Closed`), `severity`, and `resolutionNotes`. Automatically tracks `resolvedBy` and `resolvedAt`, and sends `incident_resolved` notification. |

---

## 11. Notifications (`/api/notifications`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/notifications` | Protected | Paginated user notifications (`unreadOnly=true`, `page`, `limit`) plus `unreadCount`. |
| `PATCH` | `/api/notifications/:id/read` | Protected | Mark a single notification as read. |
| `PATCH` | `/api/notifications/read-all` | Protected | Mark all unread notifications for the authenticated user as read. |

---

## 12. DeployGuard AI Guide (`/api/assistant`)

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/assistant/status` | Public | Returns `{ configured, model, mode }` showing whether `GEMINI_API_KEY` is configured (`gemini`) or using the built-in guide (`guide`). |
| `POST` | `/api/assistant/chat` | Public (Rate-limited) | Answers questions about how DeployGuard works (`message`, optional `history` array). Uses Google Gemini API (`x-goog-api-key`) when `GEMINI_API_KEY` is configured; otherwise returns a grounded built-in guide answer. |
