import mongoose from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectDB } from '../config/db.js';

describe('Database Connection Failure Handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('propagates connection failure when MongoDB is unreachable', async () => {
    vi.spyOn(mongoose, 'connect').mockRejectedValueOnce(
      new Error('MongoNetworkError: connect ECONNREFUSED 127.0.0.1:27017')
    );

    await expect(connectDB('mongodb://127.0.0.1:27999/unreachable')).rejects.toThrow(
      /ECONNREFUSED/
    );
  });
});
