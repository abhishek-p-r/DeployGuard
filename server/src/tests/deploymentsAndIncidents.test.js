import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  Deployment,
  DeploymentConfiguration,
  DeploymentStageLog,
  HealthMetric,
  Incident,
  Notification,
  Project,
  RiskAssessment,
  User,
} from '../models/index.js';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/deployguard_test';

describe('Deployment Simulator & Incident Management API (Phases 6 & 7)', () => {
  let token;
  let projectId;
  let configId;

  beforeAll(async () => {
    await connectDB(TEST_DB_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      DeploymentConfiguration.deleteMany({}),
      RiskAssessment.deleteMany({}),
      Deployment.deleteMany({}),
      DeploymentStageLog.deleteMany({}),
      Incident.deleteMany({}),
      HealthMetric.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Pipeline Operator',
      email: 'ops@deployguard.dev',
      password: 'Password123!',
    });
    token = reg.body.data.token;

    const proj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Order Engine',
        description: 'Order placement and fulfillment pipeline.',
        technology: 'MERN Stack',
      });
    projectId = proj.body.data.project._id;

    const cfg = await request(app)
      .post('/api/configurations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Order Engine Prod',
        project: projectId,
        version: '1.0.0',
        environment: 'Production',
        buildCommand: 'npm run build',
        testCommand: 'npm test',
        requiredEnvVars: ['PORT', 'MONGODB_URI'],
        healthCheckEndpoint: '/api/ping',
        notes: 'Initial prod release',
        isVerified: true,
      });
    configId = cfg.body.data.configuration._id;
  });

  afterAll(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      DeploymentConfiguration.deleteMany({}),
      RiskAssessment.deleteMany({}),
      Deployment.deleteMany({}),
      DeploymentStageLog.deleteMany({}),
      Incident.deleteMany({}),
      HealthMetric.deleteMany({}),
      Notification.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it('executes a 6-stage successful simulated deployment and updates project version', async () => {
    const createRes = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        configurationId: configId,
        version: '1.0.0',
        environment: 'Production',
        scenario: 'success',
      });

    expect(createRes.statusCode).toBe(201);
    const deploymentId = createRes.body.data.deployment._id;

    const simRes = await request(app)
      .post(`/api/deployments/${deploymentId}/simulate`)
      .set('Authorization', `Bearer ${token}`)
      .send({ scenario: 'success' });

    expect(simRes.statusCode).toBe(200);
    expect(simRes.body.data.deployment.status).toBe('Successful');
    expect(simRes.body.data.stageLogs).toHaveLength(6);
    expect(simRes.body.data.stageLogs.every((s) => s.status === 'Successful')).toBe(true);

    const projectRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${token}`);
    const prodEnv = projectRes.body.data.project.configuredEnvironments.find(
      (e) => e.environment === 'Production'
    );
    expect(prodEnv.currentVersion).toBe('1.0.0');
  });

  it('fails deterministic test_failure scenario, skips later stages, auto-creates Incident, and resolves it', async () => {
    const createRes = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        configurationId: configId,
        version: '1.1.0',
        environment: 'Production',
        scenario: 'test_failure',
      });
    const deploymentId = createRes.body.data.deployment._id;

    const simRes = await request(app)
      .post(`/api/deployments/${deploymentId}/simulate`)
      .set('Authorization', `Bearer ${token}`)
      .send({ scenario: 'test_failure' });

    expect(simRes.statusCode).toBe(200);
    expect(simRes.body.data.deployment.status).toBe('Failed');
    expect(simRes.body.data.stageLogs[2].status).toBe('Failed');
    expect(simRes.body.data.stageLogs[3].status).toBe('Skipped');

    const incRes = await request(app)
      .get('/api/incidents')
      .set('Authorization', `Bearer ${token}`);
    expect(incRes.statusCode).toBe(200);
    expect(incRes.body.data.incidents).toHaveLength(1);
    const incident = incRes.body.data.incidents[0];
    expect(incident.severity).toBe('Critical');
    expect(incident.status).toBe('Open');

    const resolveRes = await request(app)
      .put(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'Resolved',
        resolutionNotes: 'Fixed regression in order tax calculation.',
      });
    expect(resolveRes.statusCode).toBe(200);
    expect(resolveRes.body.data.incident.status).toBe('Resolved');
    expect(resolveRes.body.data.incident.resolvedAt).toBeTruthy();
  });

  it('supports cancelling a pending simulated deployment', async () => {
    const createRes = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        configurationId: configId,
        version: '1.2.0',
        environment: 'Staging',
      });
    const deploymentId = createRes.body.data.deployment._id;

    const cancelRes = await request(app)
      .post(`/api/deployments/${deploymentId}/cancel`)
      .set('Authorization', `Bearer ${token}`);
    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.body.data.deployment.status).toBe('Cancelled');
  });
});
