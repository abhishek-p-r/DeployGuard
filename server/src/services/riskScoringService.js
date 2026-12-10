/**
 * Deterministic, rule-based Deployment Risk Scoring Engine.
 * Evaluates deployment configuration parameters on a 0–100 scale without randomness.
 */

const SEMVER_REGEX = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export const RISK_RULES = [
  {
    ruleId: 'MISSING_ENV_VARS',
    title: 'Missing required environment variable names',
    severity: 'High',
    points: 20,
    whyItMatters:
      'Without declared environment variable contracts, deployments can crash at runtime or silently fall back to insecure defaults.',
    recommendedAction:
      'Declare all required uppercase environment variable names (e.g., PORT, MONGODB_URI, JWT_SECRET) without storing secret values.',
    check: (cfg) => Array.isArray(cfg.requiredEnvVars) && cfg.requiredEnvVars.length > 0,
  },
  {
    ruleId: 'MISSING_HEALTH_ENDPOINT',
    title: 'Missing or invalid health-check endpoint',
    severity: 'High',
    points: 18,
    whyItMatters:
      'Load balancers and release orchestrators rely on a valid HTTP health route (starting with /) to verify readiness before routing traffic.',
    recommendedAction:
      'Configure a dedicated readiness/liveness path such as /api/ping or /healthz.',
    check: (cfg) =>
      typeof cfg.healthCheckEndpoint === 'string' &&
      cfg.healthCheckEndpoint.trim().startsWith('/') &&
      cfg.healthCheckEndpoint.trim().length >= 2,
  },
  {
    ruleId: 'MISSING_TEST_COMMAND',
    title: 'Missing automated test command',
    severity: 'Medium',
    points: 15,
    whyItMatters:
      'Releasing builds without an automated test stage increases the likelihood of shipping regressions or broken API contracts.',
    recommendedAction: 'Specify a deterministic test command such as "npm test" or "vitest run".',
    check: (cfg) => typeof cfg.testCommand === 'string' && cfg.testCommand.trim().length > 0,
  },
  {
    ruleId: 'MISSING_BUILD_COMMAND',
    title: 'Missing build command',
    severity: 'Medium',
    points: 12,
    whyItMatters:
      'An explicit build step validates bundling, asset compilation, and dependency resolution prior to release.',
    recommendedAction: 'Provide a reproducible build command such as "npm run build".',
    check: (cfg) => typeof cfg.buildCommand === 'string' && cfg.buildCommand.trim().length > 0,
  },
  {
    ruleId: 'PROD_WITHOUT_TESTS',
    title: 'Production target without test validation',
    severity: 'Critical',
    points: 20,
    whyItMatters:
      'Deploying directly to Production with no automated test suite exposes live users to unverified code changes.',
    recommendedAction:
      'Add an automated test command or verify the release in Staging before targeting Production.',
    check: (cfg) => {
      if (cfg.environment !== 'Production') return true;
      return typeof cfg.testCommand === 'string' && cfg.testCommand.trim().length > 0;
    },
  },
  {
    ruleId: 'INVALID_SEMVER',
    title: 'Non-standard version format',
    severity: 'Medium',
    points: 10,
    whyItMatters:
      'Semantic versioning (MAJOR.MINOR.PATCH) enables unambiguous release ordering, dependency tracking, and safe rollbacks.',
    recommendedAction: 'Use standard SemVer format such as 1.0.0 or 2.4.1-rc.1.',
    check: (cfg) =>
      typeof cfg.version === 'string' && SEMVER_REGEX.test(cfg.version.trim().replace(/^v/i, '')),
  },
  {
    ruleId: 'INCOMPLETE_CONFIGURATION',
    title: 'Incomplete configuration metadata or release notes',
    severity: 'Low',
    points: 10,
    whyItMatters:
      'Missing release notes or descriptive configuration names slow down post-deployment debugging and rollback decisions.',
    recommendedAction:
      'Provide a descriptive configuration name and concise release notes summarizing changes.',
    check: (cfg) =>
      typeof cfg.name === 'string' &&
      cfg.name.trim().length >= 3 &&
      typeof cfg.notes === 'string' &&
      cfg.notes.trim().length >= 5,
  },
  {
    ruleId: 'UNVERIFIED_CONFIGURATION',
    title: 'Unverified deployment configuration',
    severity: 'Medium',
    points: 15,
    whyItMatters:
      'Unreviewed configuration changes can introduce port mismatches, missing variables, or unintended environment targets.',
    recommendedAction:
      'Have a team member review the configuration and mark it as Verified before deployment.',
    check: (cfg) => Boolean(cfg.isVerified),
  },
];

export function categorizeRiskScore(score) {
  if (score <= 24) return 'Low Risk';
  if (score <= 49) return 'Moderate Risk';
  if (score <= 74) return 'High Risk';
  return 'Critical Risk';
}

export function evaluateDeploymentRisk(configInput = {}, policyMaxScore = 74) {
  const normalized = {
    name: configInput.name || '',
    version: configInput.version || '',
    environment: configInput.environment || 'Development',
    buildCommand: configInput.buildCommand || '',
    testCommand: configInput.testCommand || '',
    requiredEnvVars: Array.isArray(configInput.requiredEnvVars)
      ? configInput.requiredEnvVars.filter(Boolean)
      : [],
    healthCheckEndpoint: configInput.healthCheckEndpoint || '',
    notes: configInput.notes || '',
    isVerified: Boolean(configInput.isVerified),
  };

  const issues = [];
  const passedChecks = [];
  let rawPoints = 0;

  for (const rule of RISK_RULES) {
    const passed = rule.check(normalized);
    if (passed) {
      passedChecks.push({
        ruleId: rule.ruleId,
        title: rule.title,
      });
    } else {
      rawPoints += rule.points;
      issues.push({
        ruleId: rule.ruleId,
        title: rule.title,
        severity: rule.severity,
        points: rule.points,
        whyItMatters: rule.whyItMatters,
        recommendedAction: rule.recommendedAction,
      });
    }
  }

  const score = Math.min(100, Math.max(0, rawPoints));
  const category = categorizeRiskScore(score);
  const policyAllowed = score <= policyMaxScore;

  let policyReason;
  if (category === 'Low Risk') {
    policyReason = 'Allowed: Configuration meets deployment safety policy with low risk.';
  } else if (category === 'Moderate Risk' && policyAllowed) {
    policyReason =
      'Allowed with caution: Moderate risk detected. Review recommended actions before Production release.';
  } else if (policyAllowed) {
    policyReason =
      'Allowed under threshold with warnings: High risk score requires remediation and close monitoring.';
  } else {
    policyReason = `Blocked by policy: Risk score (${score}/100) exceeds maximum allowed threshold (${policyMaxScore}/100).`;
  }

  return {
    configurationSnapshot: normalized,
    score,
    category,
    policyAllowed,
    policyReason,
    issues,
    passedChecks,
  };
}
