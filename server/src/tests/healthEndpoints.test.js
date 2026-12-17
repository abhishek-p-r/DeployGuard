import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../app.js';

describe('Root & Render Health Endpoints', () => {
  it('GET / returns HTTP 200 with service metadata', async () => {
    const res = await request(app).get('/');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'DeployGuard API is running successfully',
      environment: 'test',
    });
  });

  it('GET /health returns HTTP 200 for Render health checks', async () => {
    const res = await request(app).get('/health');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'DeployGuard server is healthy',
    });
  });

  it('returns existing 404 JSON response for unknown routes', async () => {
    const res = await request(app).get('/this-route-does-not-exist');

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/route not found/i);
  });

  it('allows CORS preflight and requests from Render frontend origin', async () => {
    const res = await request(app)
      .options('/api/assistant/chat')
      .set('Origin', 'https://deployguard-frontend.onrender.com')
      .set('Access-Control-Request-Method', 'POST');

    expect(res.statusCode).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(
      'https://deployguard-frontend.onrender.com'
    );
  });

  it('enables trust proxy so X-Forwarded-For does not trigger rate-limit warnings behind Render', async () => {
    expect(app.get('trust proxy')).toBe(1);

    const res = await request(app)
      .get('/api/assistant/status')
      .set('X-Forwarded-For', '203.0.113.10');

    expect(res.statusCode).toBe(200);
  });
});
