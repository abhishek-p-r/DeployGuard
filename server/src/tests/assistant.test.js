import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../app.js';

describe('DeployGuard AI Assistant Endpoints', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalFetch = global.fetch;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('GET /api/assistant/status reports guide mode when GEMINI_API_KEY is unset', async () => {
    delete process.env.GEMINI_API_KEY;

    const res = await request(app).get('/api/assistant/status');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.configured).toBe(false);
    expect(res.body.data.mode).toBe('guide');
  });

  it('POST /api/assistant/chat rejects empty message with HTTP 400', async () => {
    const res = await request(app).post('/api/assistant/chat').send({ message: '   ' });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/assistant/chat returns built-in guide reply when GEMINI_API_KEY is unset', async () => {
    delete process.env.GEMINI_API_KEY;

    const res = await request(app)
      .post('/api/assistant/chat')
      .send({ message: 'How does the deterministic risk score work?' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.mode).toBe('guide');
    expect(res.body.data.reply).toMatch(/8 rule-based checks/i);
  });

  it('POST /api/assistant/chat calls Gemini API using x-goog-api-key header when configured', async () => {
    process.env.GEMINI_API_KEY = 'test-gemini-key-only';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: 'DeployGuard scores configurations deterministically from 0 to 100 and simulates a 6-stage pipeline.',
                },
              ],
            },
          },
        ],
      }),
    });
    global.fetch = fetchMock;

    const res = await request(app)
      .post('/api/assistant/chat')
      .send({
        message: 'How does DeployGuard work?',
        history: [{ role: 'user', text: 'Hi' }],
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.mode).toBe('gemini');
    expect(res.body.data.configured).toBe(true);
    expect(res.body.data.reply).toMatch(/0 to 100/i);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toMatch(/generativelanguage\.googleapis\.com\/v1beta\/models\/.+:generateContent$/);
    expect(options.headers['x-goog-api-key']).toBe('test-gemini-key-only');
  });
});
