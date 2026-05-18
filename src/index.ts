import { Router } from './router';
import { DatabaseService } from './db';
import { CacheService } from './cache';
import type { Env } from './types';
export type { Env } from './types';
import type { ExecutionContext } from '@cloudflare/workers-types';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const router = new Router();
    const db = new DatabaseService(env);
    const cache = new CacheService();

    router.get('/api/health', async () => {
      return new Response(JSON.stringify({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        region: request.cf?.colo || 'unknown'
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    });

    router.get('/api/users', async () => {
      const cacheKey = 'users:all';
      
      const cached = await cache.get(cacheKey);
      if (cached) {
        return new Response(JSON.stringify({
          data: cached,
          source: 'cache',
          region: request.cf?.colo || 'unknown'
        }), {
          headers: { 
            'Content-Type': 'application/json',
            'X-Cache': 'HIT'
          }
        });
      }

      const startTime = Date.now();
      const users = await db.getUsers();
      const queryTime = Date.now() - startTime;

      ctx.waitUntil(cache.set(cacheKey, users, parseInt(env.CACHE_TTL || '300')));

      return new Response(JSON.stringify({
        data: users,
        source: 'database',
        queryTime: `${queryTime}ms`,
        region: request.cf?.colo || 'unknown'
      }), {
        headers: { 
          'Content-Type': 'application/json',
          'X-Cache': 'MISS',
          'X-Query-Time': `${queryTime}ms`
        }
      });
    });

    router.get('/api/users/:id', async (params) => {
      const id = params?.id;
      if (!id) {
        return new Response(JSON.stringify({ error: 'User ID is required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      const cacheKey = `user:${id}`;
      
      const cached = await cache.get(cacheKey);
      if (cached) {
        return new Response(JSON.stringify({
          data: cached,
          source: 'cache',
          region: request.cf?.colo || 'unknown'
        }), {
          headers: { 
            'Content-Type': 'application/json',
            'X-Cache': 'HIT'
          }
        });
      }

      const startTime = Date.now();
      const user = await db.getUserById(id);
      const queryTime = Date.now() - startTime;

      if (!user) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      ctx.waitUntil(cache.set(cacheKey, user, parseInt(env.CACHE_TTL || '300')));

      return new Response(JSON.stringify({
        data: user,
        source: 'database',
        queryTime: `${queryTime}ms`,
        region: request.cf?.colo || 'unknown'
      }), {
        headers: { 
          'Content-Type': 'application/json',
          'X-Cache': 'MISS',
          'X-Query-Time': `${queryTime}ms`
        }
      });
    });

    router.post('/api/users', async () => {
      const body = await request.json() as { name: string; email: string };
      
      if (!body.name || !body.email) {
        return new Response(JSON.stringify({ error: 'Name and email are required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const startTime = Date.now();
      const user = await db.createUser(body);
      const queryTime = Date.now() - startTime;

      ctx.waitUntil(cache.delete('users:all'));

      return new Response(JSON.stringify({
        data: user,
        queryTime: `${queryTime}ms`,
        region: request.cf?.colo || 'unknown'
      }), {
        status: 201,
        headers: { 
          'Content-Type': 'application/json',
          'X-Query-Time': `${queryTime}ms`
        }
      });
    });

    router.put('/api/users/:id', async (params) => {
      const id = params?.id;
      if (!id) {
        return new Response(JSON.stringify({ error: 'User ID is required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      const body = await request.json() as { name?: string; email?: string };
      
      const startTime = Date.now();
      const user = await db.updateUser(id, body);
      const queryTime = Date.now() - startTime;

      if (!user) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      ctx.waitUntil(Promise.all([
        cache.delete(`user:${id}`),
        cache.delete('users:all')
      ]));

      return new Response(JSON.stringify({
        data: user,
        queryTime: `${queryTime}ms`,
        region: request.cf?.colo || 'unknown'
      }), {
        headers: { 
          'Content-Type': 'application/json',
          'X-Query-Time': `${queryTime}ms`
        }
      });
    });

    router.delete('/api/users/:id', async (params) => {
      const id = params?.id;
      if (!id) {
        return new Response(JSON.stringify({ error: 'User ID is required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      const startTime = Date.now();
      const success = await db.deleteUser(id);
      const queryTime = Date.now() - startTime;

      if (!success) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      ctx.waitUntil(Promise.all([
        cache.delete(`user:${id}`),
        cache.delete('users:all')
      ]));

      return new Response(JSON.stringify({
        message: 'User deleted successfully',
        queryTime: `${queryTime}ms`,
        region: request.cf?.colo || 'unknown'
      }), {
        headers: { 
          'Content-Type': 'application/json',
          'X-Query-Time': `${queryTime}ms`
        }
      });
    });

    router.get('/api/performance', async () => {
      const results = {
        cold_start: null as number | null,
        warm_requests: [] as number[],
        cache_comparison: {
          db_query: null as number | null,
          cache_hit: null as number | null
        }
      };

      const iterations = 5;
      
      for (let i = 0; i < iterations; i++) {
        const start = Date.now();
        await db.getUsers();
        const duration = Date.now() - start;
        
        if (i === 0) {
          results.cold_start = duration;
        } else {
          results.warm_requests.push(duration);
        }
      }

      const dbStart = Date.now();
      await db.getUsers();
      results.cache_comparison.db_query = Date.now() - dbStart;

      await cache.set('perf:test', { test: true }, 60);
      const cacheStart = Date.now();
      await cache.get('perf:test');
      results.cache_comparison.cache_hit = Date.now() - cacheStart;

      return new Response(JSON.stringify({
        performance_analysis: results,
        region: request.cf?.colo || 'unknown',
        timestamp: new Date().toISOString()
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    });

    return router.handle(request);
  }
};
