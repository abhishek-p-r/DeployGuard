import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  DeploymentConfiguration,
  Notification,
  Project,
  RiskAssessment,
  User,
} from '../models/index.js';
import { categorizeRiskScore, evaluateDeploymentRisk } from '../services/riskScoringService.js';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/deployguard_test';

describe('Risk Scoring Engine Unit Tests (Phase 5)', () => {
  it('returns deterministic 0 Low Risk for complete, verified SemVer production config', () => {
    const result = evaluateDeploymentRisk({
      name: 'Verified Production Config',
      version: '2.1.0',
      environment: 'Production',
      buildCommand: 'npm run build',
      testCommand: 'npm test',
      requiredEnvVars: ['PORT', 'MONGODB_URI', 'JWT_SECRET'],
      healthCheckEndpoint: '/api/ping',
      notes: 'All checks reviewed by release lead.',
      isVerified: true,
    });

    expect(result.score).toBe(0);
    expect(result.category).toBe('Low Risk');
    expect(result.policyAllowed).toBe(true);
    expect(result.issues).toHaveLength(0);
    expect(result.passedChecks).toHaveLength(8);
  });

  it('flags missing tests in Production and invalid version as Critical Risk', () => {
    const result = evaluateDeploymentRisk({
      name: 'x',
      version: 'latest',
      environment: 'Production',
      buildCommand: '',
      testCommand: '',
      requiredEnvVars: [],
      healthCheckEndpoint: '',
      notes: '',
      isVerified: false,
    });

    expect(result.score).toBe(100);
    expect(result.category).toBe('Critical Risk');
    expect(result.policyAllowed).toBe(false);
    expect(result.issues.some((i) => i.ruleId === 'PROD_WITHOUT_TESTS')).toBe(true);
    expect(result.issues.some((i) => i.ruleId === 'INVALID_SEMVER')).toBe(true);
  });

  it('maps score ranges to exact categories', () => {
    expect(categorizeRiskScore(0)).toBe('Low Risk');
    expect(categorizeRiskScore(24)).toBe('Low Risk');
    expect(categorizeRiskScore(25)).toBe('Moderate Risk');
    expect(categorizeRiskScore(49)).toBe('Moderate Risk');
    expect(categorizeRiskScore(50)).toBe('High Risk');
    expect(categorizeRiskScore(74)).toBe('High Risk');
    expect(categorizeRiskScore(75)).toBe('Critical Risk');
    expect(categorizeRiskScore(100)).toBe('Critical Risk');
  });
});

describe('Risk Analysis API (Phase 5)', () => {
  let token;
  let projectId;

  beforeAll(async () => {
    await connectDB(TEST_DB_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      DeploymentConfiguration.deleteMany({}),
      RiskAssessment.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Risk Tester',
      email: 'risk@deployguard.dev',
      password: 'Password123!',
    });
    token = reg.body.data.token;

    const proj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Risk Target App',
        description: 'App evaluated for deployment risks.',
        technology: 'React / Node',
      });
    projectId = proj.body.data.project._id;
  });

  afterAll(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      DeploymentConfiguration.deleteMany({}),
      RiskAssessment.deleteMany({}),
      Notification.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it('analyzes risk, persists history, retrieves detail, and emits critical notification', async () => {
    const analyzeRes = await request(app)
      .post('/api/risk/analyze')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        name: 'Risky Prod Release',
        version: 'bad-ver',
        environment: 'Production',
        requiredEnvVars: [],
        testCommand: '',
        buildCommand: '',
        healthCheckEndpoint: '',
        isVerified: false,
      });

    expect(analyzeRes.statusCode).toBe(201);
    const assessment = analyzeRes.body.data.assessment;
    expect(assessment.score).toBe(100);
    expect(assessment.category).toBe('Critical Risk');
    expect(assessment.policyAllowed).toBe(false);

    const historyRes = await request(app)
      .get('/api/risk/history')
      .set('Authorization', `Bearer ${token}`);
    expect(historyRes.statusCode).toBe(200);
    expect(historyRes.body.data.assessments).toHaveLength(1);

    const detailRes = await request(app)
      .get(`/api/risk/${assessment._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(detailRes.statusCode).toBe(200);
    expect(detailRes.body.data.assessment.issues.length).toBeGreaterThan(0);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${token}`);
    expect(notifRes.body.data.notifications.some((n) => n.type === 'critical_risk')).toBe(true);
  });
});
