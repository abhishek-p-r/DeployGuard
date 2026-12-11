import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/index.js';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/deployguard_test';

describe('Authentication API (Phase 2)', () => {
  beforeAll(async () => {
    await connectDB(TEST_DB_URI);
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  afterAll(async () => {
    await User.deleteMany({});
    await disconnectDB();
  });

  it('registers a new developer account, hashes password, and ignores elevated role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@deployguard.dev',
      password: 'Password123!',
      role: 'Admin',
      jobTitle: 'Backend Intern',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('ada@deployguard.dev');
    expect(res.body.data.user.role).toBe('Developer');
    expect(res.body.data.user.password).toBeUndefined();

    const saved = await User.findOne({ email: 'ada@deployguard.dev' }).select('+password');
    expect(saved.password).not.toBe('Password123!');
    expect(saved.password.startsWith('$2')).toBe(true);
  });

  it('rejects duplicate email registration with 409', async () => {
    await User.create({
      name: 'Grace Hopper',
      email: 'grace@deployguard.dev',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Grace Clone',
      email: 'grace@deployguard.dev',
      password: 'Password123!',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Linus Torvalds',
      email: 'linus@deployguard.dev',
      password: 'Password123!',
    });

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'linus@deployguard.dev',
      password: 'Password123!',
    });
    expect(okRes.statusCode).toBe(200);
    expect(okRes.body.data.token).toBeTruthy();

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'linus@deployguard.dev',
      password: 'WrongPassword!',
    });
    expect(badRes.statusCode).toBe(401);
    expect(badRes.body.success).toBe(false);
  });

  it('protects /api/auth/me and returns user profile with valid JWT', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.statusCode).toBe(401);

    const invalidRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidRes.statusCode).toBe(401);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Margaret Hamilton',
      email: 'margaret@deployguard.dev',
      password: 'Password123!',
    });
    const token = regRes.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.data.user.email).toBe('margaret@deployguard.dev');
  });

  it('restricts Admin-only user listing from Developer users', async () => {
    const devReg = await request(app).post('/api/auth/register').send({
      name: 'Dev User',
      email: 'dev@deployguard.dev',
      password: 'Password123!',
    });

    const forbiddenRes = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${devReg.body.data.token}`);
    expect(forbiddenRes.statusCode).toBe(403);

    await User.create({
      name: 'Admin User',
      email: 'admin@deployguard.dev',
      password: 'Password123!',
      role: 'Admin',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@deployguard.dev',
      password: 'Password123!',
    });

    const allowedRes = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${adminLogin.body.data.token}`);
    expect(allowedRes.statusCode).toBe(200);
    expect(allowedRes.body.data.users.length).toBe(2);
  });

  it('allows Admin to update user role and active status while preventing self-deactivation and invalid inputs', async () => {
    const devReg = await request(app).post('/api/auth/register').send({
      name: 'Target Dev',
      email: 'target@deployguard.dev',
      password: 'Password123!',
    });
    const targetId = devReg.body.data.user._id;

    const adminUser = await User.create({
      name: 'Platform Admin',
      email: 'superadmin@deployguard.dev',
      password: 'Password123!',
      role: 'Admin',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'superadmin@deployguard.dev',
      password: 'Password123!',
    });
    const adminToken = adminLogin.body.data.token;

    // Developer cannot update users
    const devPatch = await request(app)
      .patch(`/api/auth/users/${targetId}`)
      .set('Authorization', `Bearer ${devReg.body.data.token}`)
      .send({ role: 'Admin' });
    expect(devPatch.statusCode).toBe(403);

    // Invalid MongoID is rejected with 400
    const badIdRes = await request(app)
      .patch('/api/auth/users/not-a-valid-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'Admin' });
    expect(badIdRes.statusCode).toBe(400);

    // Admin updates target role and deactivates account
    const patchRes = await request(app)
      .patch(`/api/auth/users/${targetId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'Admin', isActive: false });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.data.user.role).toBe('Admin');
    expect(patchRes.body.data.user.isActive).toBe(false);

    // Deactivated user cannot log in
    const deactivatedLogin = await request(app).post('/api/auth/login').send({
      email: 'target@deployguard.dev',
      password: 'Password123!',
    });
    expect(deactivatedLogin.statusCode).toBe(403);

    // Admin cannot deactivate their own account
    const selfDeactivate = await request(app)
      .patch(`/api/auth/users/${adminUser._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(selfDeactivate.statusCode).toBe(400);
  });
});
