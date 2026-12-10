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
  Rollback,
  User,
} from '../models/index.js';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/deployguard_test';

describe('Rollbacks, Simulated Health & Notifications API (Phases 7 & 8)', () => {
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
      Rollback.deleteMany({}),
      HealthMetric.deleteMany({}),
      Incident.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Release Manager',
      email: 'release@deployguard.dev',
      password: 'Password123!',
    });
    token = reg.body.data.token;

    const proj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Core Gateway',
        description: 'Edge routing and auth proxy.',
        technology: 'Node.js',
      });
    projectId = proj.body.data.project._id;

    const cfg = await request(app)
      .post('/api/configurations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Gateway Config',
        project: projectId,
        version: '1.0.0',
        environment: 'Production',
        buildCommand: 'npm run build',
        testCommand: 'npm test',
        requiredEnvVars: ['PORT'],
        healthCheckEndpoint: '/api/ping',
        notes: 'Stable baseline',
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
      Rollback.deleteMany({}),
      HealthMetric.deleteMany({}),
      Incident.deleteMany({}),
      Notification.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it('rejects rollback to failed deployment and succeeds on previously successful deployment while preserving history', async () => {
    // 1. Successful v1.0.0 deployment
    const dep1 = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId, configurationId: configId, version: '1.0.0', environment: 'Production' });
    await request(app)
      .post(`/api/deployments/${dep1.body.data.deployment._id}/simulate`)
      .set('Authorization', `Bearer ${token}`)
      .send({ scenario: 'success' });

    // 2. Failed v1.1.0 deployment
    const dep2 = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        configurationId: configId,
        version: '1.1.0',
        environment: 'Production',
        scenario: 'healthcheck_failure',
      });
    await request(app)
      .post(`/api/deployments/${dep2.body.data.deployment._id}/simulate`)
      .set('Authorization', `Bearer ${token}`)
      .send({ scenario: 'healthcheck_failure' });

    // Reject rollback targeting failed deployment
    const badRollback = await request(app)
      .post('/api/rollbacks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        environment: 'Production',
        targetDeploymentId: dep2.body.data.deployment._id,
        reason: 'Attempt invalid rollback to failed release',
      });
    expect(badRollback.statusCode).toBe(400);

    // Succeed rollback targeting v1.0.0
    const goodRollback = await request(app)
      .post('/api/rollbacks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        environment: 'Production',
        targetDeploymentId: dep1.body.data.deployment._id,
        reason: 'v1.1.0 failed health checks; reverting to stable v1.0.0.',
      });
    expect(goodRollback.statusCode).toBe(201);
    expect(goodRollback.body.data.rollback.toVersion).toBe('1.0.0');
    expect(goodRollback.body.data.rollback.isSimulated).toBe(true);

    // Deployment history remains intact (still 2 deployments)
    const historyRes = await request(app)
      .get('/api/deployments')
      .set('Authorization', `Bearer ${token}`);
    expect(historyRes.body.data.deployments).toHaveLength(2);
  });

  it('retrieves simulated health metrics and marks notifications read', async () => {
    const simHealth = await request(app)
      .post('/api/health/simulate')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId, environment: 'Production', mode: 'spike' });
    expect(simHealth.statusCode).toBe(201);
    expect(simHealth.body.data.isSimulated).toBe(true);

    const statusRes = await request(app)
      .get('/api/health/status')
      .set('Authorization', `Bearer ${token}`);
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.body.data.isSimulated).toBe(true);

    const metricsRes = await request(app)
      .get('/api/health/metrics')
      .set('Authorization', `Bearer ${token}`);
    expect(metricsRes.statusCode).toBe(200);
    expect(metricsRes.body.data.metrics.length).toBeGreaterThan(0);

    // Create deployment to generate notification, then mark read
    const dep = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({ projectId, configurationId: configId, version: '1.0.0', environment: 'Production' });
    await request(app)
      .post(`/api/deployments/${dep.body.data.deployment._id}/simulate`)
      .set('Authorization', `Bearer ${token}`)
      .send({ scenario: 'success' });

    const listNotif = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${token}`);
    expect(listNotif.body.data.unreadCount).toBeGreaterThan(0);

    const readAll = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${token}`);
    expect(readAll.statusCode).toBe(200);

    const afterRead = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${token}`);
    expect(afterRead.body.data.unreadCount).toBe(0);
  });
});
