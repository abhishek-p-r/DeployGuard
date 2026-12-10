import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Deployment, Project, RiskAssessment, Rollback, User } from '../models/index.js';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/deployguard_test';

describe('Dashboard API (Phase 3)', () => {
  let devToken;
  let devUser;
  let otherUser;

  beforeAll(async () => {
    await connectDB(TEST_DB_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Deployment.deleteMany({}),
      RiskAssessment.deleteMany({}),
      Rollback.deleteMany({}),
    ]);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Dev One',
      email: 'dev1@deployguard.dev',
      password: 'Password123!',
    });
    devToken = reg.body.data.token;
    devUser = reg.body.data.user;

    otherUser = await User.create({
      name: 'Dev Two',
      email: 'dev2@deployguard.dev',
      password: 'Password123!',
    });
  });

  afterAll(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      Deployment.deleteMany({}),
      RiskAssessment.deleteMany({}),
      Rollback.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it('aggregates scoped project and deployment metrics from MongoDB', async () => {
    const ownedProject = await Project.create({
      name: 'Auth Service',
      description: 'Core identity service',
      technology: 'Node.js / Express',
      environment: 'Production',
      owner: devUser._id,
    });

    const foreignProject = await Project.create({
      name: 'Private Service',
      description: 'Belongs to another developer',
      technology: 'Python',
      environment: 'Staging',
      owner: otherUser._id,
    });

    await Deployment.create([
      {
        deploymentCode: 'DEP-001',
        project: ownedProject._id,
        version: '1.0.0',
        environment: 'Production',
        riskScore: 15,
        status: 'Successful',
        triggeredBy: devUser._id,
      },
      {
        deploymentCode: 'DEP-002',
        project: ownedProject._id,
        version: '1.1.0',
        environment: 'Production',
        riskScore: 65,
        status: 'Failed',
        failureReason: 'Simulated unit test failure',
        triggeredBy: devUser._id,
      },
      {
        deploymentCode: 'DEP-003',
        project: foreignProject._id,
        version: '2.0.0',
        environment: 'Staging',
        riskScore: 10,
        status: 'Successful',
        triggeredBy: otherUser._id,
      },
    ]);

    const statsRes = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${devToken}`);

    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.summary.totalProjects).toBe(1);
    expect(statsRes.body.data.summary.totalDeployments).toBe(2);
    expect(statsRes.body.data.summary.successfulDeployments).toBe(1);
    expect(statsRes.body.data.summary.failedDeployments).toBe(1);
    expect(statsRes.body.data.summary.highRiskDeployments).toBe(1);

    const activityRes = await request(app)
      .get('/api/dashboard/activity')
      .set('Authorization', `Bearer ${devToken}`);
    expect(activityRes.statusCode).toBe(200);
    expect(activityRes.body.data.latestDeployments).toHaveLength(2);
    expect(activityRes.body.data.latestFailedDeployments).toHaveLength(1);
  });
});
