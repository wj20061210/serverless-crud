import { describe, it, expect, beforeEach } from 'vitest';
import worker, { Env } from './index';

const createMockEnv = (): Env => ({
  SUPABASE_URL: 'https://test.supabase.co',
  SUPABASE_ANON_KEY: 'test-key',
  CACHE_TTL: '300'
});

const createMockContext = () => ({
  waitUntil: () => {},
  passThroughOnException: () => {}
});

describe('Serverless CRUD API', () => {
  let env: Env;

  beforeEach(() => {
    env = createMockEnv();
  });

  describe('Health Check', () => {
    it('should return healthy status', async () => {
      const request = new Request('http://localhost/api/health');
      const ctx = createMockContext();
      
      const response = await worker.fetch(request, env, ctx as never);
      const data = await response.json() as { status: string; timestamp: string };
      
      expect(response.status).toBe(200);
      expect(data.status).toBe('healthy');
      expect(data).toHaveProperty('timestamp');
    });
  });

  describe('Router', () => {
    it('should return 404 for unknown routes', async () => {
      const request = new Request('http://localhost/unknown');
      const ctx = createMockContext();
      
      const response = await worker.fetch(request, env, ctx as never);
      const data = await response.json() as { error: string };
      
      expect(response.status).toBe(404);
      expect(data.error).toBe('Not found');
    });

    it('should return 405 for unsupported methods', async () => {
      const request = new Request('http://localhost/api/users', { method: 'PATCH' });
      const ctx = createMockContext();
      
      const response = await worker.fetch(request, env, ctx as never);
      const data = await response.json() as { error: string };
      
      expect(response.status).toBe(405);
      expect(data.error).toBe('Method not allowed');
    });
  });

  describe('Cache Service', () => {
    it('should cache and retrieve values', async () => {
      const { CacheService } = await import('./cache');
      const cache = new CacheService();
      
      await cache.set('test-key', { data: 'test' }, 60);
      const result = await cache.get('test-key');
      
      expect(result).toEqual({ data: 'test' });
    });

    it('should return null for expired cache', async () => {
      const { CacheService } = await import('./cache');
      const cache = new CacheService();
      
      await cache.set('test-key', { data: 'test' }, 0);
      
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const result = await cache.get('test-key');
      expect(result).toBeNull();
    });
  });
});
