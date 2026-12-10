import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { DeploymentConfiguration, Project, User } from '../models/index.js';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/deployguard_test';

describe('Projects & Configurations API (Phase 4)', () => {
  let ownerToken;
  let otherToken;

  beforeAll(async () => {
    await connectDB(TEST_DB_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      DeploymentConfiguration.deleteMany({}),
    ]);

    const u1 = await request(app).post('/api/auth/register').send({
      name: 'Owner Dev',
      email: 'owner@deployguard.dev',
      password: 'Password123!',
    });
    ownerToken = u1.body.data.token;

    const u2 = await request(app).post('/api/auth/register').send({
      name: 'Other Dev',
      email: 'other@deployguard.dev',
      password: 'Password123!',
    });
    otherToken = u2.body.data.token;
  });

  afterAll(async () => {
    await Promise.all([
      User.deleteMany({}),
      Project.deleteMany({}),
      DeploymentConfiguration.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it('performs full Project CRUD and enforces ownership isolation', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Checkout API',
        description: 'Handles cart totals and order confirmations.',
        repositoryUrl: 'https://github.com/example/checkout-api',
        technology: 'Node.js / Express',
        environment: 'Staging',
      });

    expect(createRes.statusCode).toBe(201);
    const projectId = createRes.body.data.project._id;

    // Other developer cannot access or delete owner's project
    const forbiddenGet = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(forbiddenGet.statusCode).toBe(403);

    const forbiddenDelete = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(forbiddenDelete.statusCode).toBe(403);

    // Owner updates project
    const updateRes = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'Maintenance', environment: 'Production' });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.project.status).toBe('Maintenance');

    // Owner deletes project
    const delRes = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(delRes.statusCode).toBe(200);
  });

  it('creates configurations and rejects secret key=value pairs in requiredEnvVars', async () => {
    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Billing Worker',
        description: 'Processes invoice generation jobs.',
        technology: 'MERN Stack',
      });
    const projectId = projRes.body.data.project._id;

    // Reject plain-text secret value
    const badCfg = await request(app)
      .post('/api/configurations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Unsafe Config',
        project: projectId,
        version: '1.0.0',
        environment: 'Production',
        requiredEnvVars: ['JWT_SECRET=supersecret123'],
      });
    expect(badCfg.statusCode).toBe(400);
    expect(badCfg.body.message).toMatch(/never store secret values/i);

    // Accept variable names only
    const okCfg = await request(app)
      .post('/api/configurations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Prod Release Config',
        project: projectId,
        version: '1.2.0',
        environment: 'Production',
        buildCommand: 'npm run build',
        testCommand: 'npm test',
        requiredEnvVars: ['PORT', 'MONGODB_URI', 'JWT_SECRET'],
        healthCheckEndpoint: '/api/ping',
        notes: 'Verified release configuration',
        isVerified: true,
      });

    expect(okCfg.statusCode).toBe(201);
    expect(okCfg.body.data.configuration.requiredEnvVars).toEqual([
      'PORT',
      'MONGODB_URI',
      'JWT_SECRET',
    ]);
  });
});
