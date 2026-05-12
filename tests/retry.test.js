import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';

import { withRetry } from '../src/retry.js';

describe('Retry Mechanism', () => {
  describe('withRetry', () => {
    it('should succeed on first attempt', async () => {
      const result = await withRetry(() => Promise.resolve('success'), { maxRetries: 2 });
      assert.strictEqual(result, 'success');
    });
    
    it('should retry and succeed on subsequent attempt', async () => {
      let attempts = 0;
      const result = await withRetry(
        () => {
          attempts++;
          if (attempts < 2) {
            const error = new Error('Temporary error');
            error.code = 'ECONNRESET';
            throw error;
          }
          return Promise.resolve('success');
        },
        { maxRetries: 2, initialDelayMs: 10, jitter: false }
      );
      assert.strictEqual(result, 'success');
      assert.strictEqual(attempts, 2);
    });
    
    it('should fail after max retries', async () => {
      let attempts = 0;
      
      await assert.rejects(
        async () => {
          await withRetry(
            () => {
              attempts++;
              const error = new Error('Server error');
              error.response = { status: 500 };
              throw error;
            },
            { maxRetries: 2, initialDelayMs: 10, jitter: false }
          );
        },
        /Server error/
      );
      
      assert.strictEqual(attempts, 3); // 1 initial + 2 retries
    });
    
    it('should not retry on non-retryable errors', async () => {
      let attempts = 0;
      
      await assert.rejects(
        async () => {
          await withRetry(
            () => {
              attempts++;
              const error = new Error('Bad request');
              error.response = { status: 400 };
              throw error;
            },
            { maxRetries: 3, initialDelayMs: 10 }
          );
        },
        /Bad request/
      );
      
      assert.strictEqual(attempts, 1); // No retries
    });
    
    it('should call onRetry callback', async () => {
      let attempts = 0;
      let retryCount = 0;
      
      await assert.rejects(
        async () => {
          await withRetry(
            () => {
              attempts++;
              const error = new Error('Timeout');
              error.code = 'ETIMEDOUT';
              throw error;
            },
            { maxRetries: 2, initialDelayMs: 10, jitter: false },
            () => { retryCount++; }
          );
        },
        /Timeout/
      );
      
      assert.strictEqual(retryCount, 2); // 2 retry callbacks
      assert.strictEqual(attempts, 3);
    });
    
    it('should apply exponential backoff with jitter', async () => {
      const delays = [];
      let attempts = 0;
      
      await assert.rejects(
        async () => {
          await withRetry(
            () => {
              attempts++;
              const error = new Error('Network error');
              error.code = 'ECONNREFUSED';
              throw error;
            },
            { 
              maxRetries: 2, 
              initialDelayMs: 100, 
              factor: 2, 
              maxDelayMs: 1000,
              jitter: false 
            },
            (error, attempt, delay) => {
              delays.push(delay);
            }
          );
        },
        /Network error/
      );
      
      // First retry: ~100ms, second retry: ~200ms
      assert.strictEqual(delays.length, 2);
      assert.ok(delays[0] >= 100 && delays[0] <= 110); // Account for jitter if enabled
      assert.ok(delays[1] >= 200 && delays[1] <= 210);
    });
    
    it('should respect maxDelayMs', async () => {
      const delays = [];
      
      await assert.rejects(
        async () => {
          await withRetry(
            () => {
              const error = new Error('Network error');
              error.code = 'ECONNRESET';
              throw error;
            },
            { 
              maxRetries: 5, 
              initialDelayMs: 1000, 
              factor: 2, 
              maxDelayMs: 3000,
              jitter: false 
            },
            (error, attempt, delay) => {
              delays.push(delay);
            }
          );
        },
        /Network error/
      );
      
      // All delays should be <= 3000ms
      delays.forEach(delay => {
        assert.ok(delay <= 3000, `Delay ${delay} exceeds maxDelayMs`);
      });
    });
    
    it('should handle synchronous errors', async () => {
      let attempts = 0;
      
      const result = await withRetry(
        () => {
          attempts++;
          if (attempts < 2) {
            const error = new Error('Sync error');
            error.code = 'ETIMEDOUT';
            throw error;
          }
          return 'sync success';
        },
        { maxRetries: 2, initialDelayMs: 10 }
      );
      
      assert.strictEqual(result, 'sync success');
      assert.strictEqual(attempts, 2);
    });
  });
});
