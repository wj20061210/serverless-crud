import express from 'express';
import { MockDatabaseService } from './src/db-mock';
import { CacheService } from './src/cache';

const app = express();
const port = 3000;

const db = new MockDatabaseService();
const cache = new CacheService();

app.use(express.json());

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    region: 'localhost'
  });
});

app.get('/api/users', async (req, res) => {
  const cacheKey = 'users:all';
  const cached = await cache.get(cacheKey);
  
  if (cached) {
    return res.json({
      data: cached,
      source: 'cache',
      region: 'localhost'
    });
  }

  const startTime = Date.now();
  const users = await db.getUsers();
  const queryTime = Date.now() - startTime;

  cache.set(cacheKey, users, 300);

  res.json({
    data: users,
    source: 'database',
    queryTime: `${queryTime}ms`,
    region: 'localhost'
  });
});

app.get('/api/users/:id', async (req, res) => {
  const { id } = req.params;
  const cacheKey = `user:${id}`;
  const cached = await cache.get(cacheKey);
  
  if (cached) {
    return res.json({
      data: cached,
      source: 'cache',
      region: 'localhost'
    });
  }

  const startTime = Date.now();
  const user = await db.getUserById(id);
  const queryTime = Date.now() - startTime;

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  cache.set(cacheKey, user, 300);

  res.json({
    data: user,
    source: 'database',
    queryTime: `${queryTime}ms`,
    region: 'localhost'
  });
});

app.post('/api/users', async (req, res) => {
  const { name, email } = req.body;
  
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  const startTime = Date.now();
  const user = await db.createUser({ name, email });
  const queryTime = Date.now() - startTime;

  cache.delete('users:all');

  res.status(201).json({
    data: user,
    queryTime: `${queryTime}ms`,
    region: 'localhost'
  });
});

app.put('/api/users/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email } = req.body;

  const startTime = Date.now();
  const user = await db.updateUser(id, { name, email });
  const queryTime = Date.now() - startTime;

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  cache.delete(`user:${id}`);
  cache.delete('users:all');

  res.json({
    data: user,
    queryTime: `${queryTime}ms`,
    region: 'localhost'
  });
});

app.delete('/api/users/:id', async (req, res) => {
  const { id } = req.params;

  const startTime = Date.now();
  const success = await db.deleteUser(id);
  const queryTime = Date.now() - startTime;

  if (!success) {
    return res.status(404).json({ error: 'User not found' });
  }

  cache.delete(`user:${id}`);
  cache.delete('users:all');

  res.json({
    message: 'User deleted successfully',
    queryTime: `${queryTime}ms`,
    region: 'localhost'
  });
});

app.get('/api/performance', async (req, res) => {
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

  res.json({
    performance_analysis: results,
    region: 'localhost',
    timestamp: new Date().toISOString()
  });
});

app.listen(port, () => {
  console.log(`🚀 Serverless CRUD API running at http://localhost:${port}`);
  console.log('📋 Available endpoints:');
  console.log('  GET    /api/health        - 健康检查');
  console.log('  GET    /api/users         - 获取所有用户');
  console.log('  GET    /api/users/:id     - 获取单个用户');
  console.log('  POST   /api/users         - 创建用户');
  console.log('  PUT    /api/users/:id     - 更新用户');
  console.log('  DELETE /api/users/:id     - 删除用户');
  console.log('  GET    /api/performance   - 性能分析');
});
