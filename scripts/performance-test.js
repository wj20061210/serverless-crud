#!/usr/bin/env node

/**
 * 性能测试脚本
 * 用于测试 Serverless API 的冷启动和缓存性能
 */

const BASE_URL = process.env.WORKER_URL || 'http://localhost:8787';

async function measureRequest(url, options = {}) {
  const start = performance.now();
  const response = await fetch(url, options);
  const end = performance.now();
  
  return {
    status: response.status,
    duration: (end - start).toFixed(2),
    cache: response.headers.get('X-Cache'),
    queryTime: response.headers.get('X-Query-Time'),
    region: response.headers.get('CF-Ray')?.split('-')[1] || 'local'
  };
}

async function testColdStart() {
  console.log('\n🧊 冷启动测试');
  console.log('='.repeat(50));
  
  const results = [];
  
  for (let i = 1; i <= 5; i++) {
    console.log(`\n请求 ${i}:`);
    const result = await measureRequest(`${BASE_URL}/api/users`);
    results.push(result);
    
    console.log(`  状态: ${result.status}`);
    console.log(`  耗时: ${result.duration}ms`);
    console.log(`  缓存: ${result.cache || 'N/A'}`);
    console.log(`  查询: ${result.queryTime || 'N/A'}`);
    console.log(`  节点: ${result.region}`);
    
    if (i < 5) {
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  const avgTime = (results.reduce((sum, r) => sum + parseFloat(r.duration), 0) / results.length).toFixed(2);
  console.log(`\n平均响应时间: ${avgTime}ms`);
}

async function testCachePerformance() {
  console.log('\n\n💾 缓存性能对比');
  console.log('='.repeat(50));
  
  // 清除缓存（通过创建新用户触发缓存失效）
  console.log('\n1. 首次请求 (Cache Miss):');
  const missResult = await measureRequest(`${BASE_URL}/api/users`);
  console.log(`   耗时: ${missResult.duration}ms`);
  console.log(`   缓存: ${missResult.cache}`);
  
  console.log('\n2. 第二次请求 (Cache Hit):');
  const hitResult = await measureRequest(`${BASE_URL}/api/users`);
  console.log(`   耗时: ${hitResult.duration}ms`);
  console.log(`   缓存: ${hitResult.cache}`);
  
  const improvement = ((parseFloat(missResult.duration) - parseFloat(hitResult.duration)) / parseFloat(missResult.duration) * 100).toFixed(1);
  console.log(`\n性能提升: ${improvement}%`);
}

async function testCRUD() {
  console.log('\n\n🔄 CRUD 操作测试');
  console.log('='.repeat(50));
  
  // CREATE
  console.log('\n1. 创建用户:');
  const createResult = await measureRequest(`${BASE_URL}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '测试用户',
      email: `test${Date.now()}@example.com`
    })
  });
  console.log(`   状态: ${createResult.status}`);
  console.log(`   耗时: ${createResult.duration}ms`);
  
  // GET (all)
  console.log('\n2. 获取所有用户:');
  const getAllResult = await measureRequest(`${BASE_URL}/api/users`);
  console.log(`   状态: ${getAllResult.status}`);
  console.log(`   耗时: ${getAllResult.duration}ms`);
  
  // 获取刚创建的用户ID (简化处理，实际应该从createResult获取)
  const users = await (await fetch(`${BASE_URL}/api/users`)).json();
  if (users.data && users.data.length > 0) {
    const userId = users.data[0].id;
    
    // GET (single)
    console.log('\n3. 获取单个用户:');
    const getOneResult = await measureRequest(`${BASE_URL}/api/users/${userId}`);
    console.log(`   状态: ${getOneResult.status}`);
    console.log(`   耗时: ${getOneResult.duration}ms`);
    
    // UPDATE
    console.log('\n4. 更新用户:');
    const updateResult = await measureRequest(`${BASE_URL}/api/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '已更新用户' })
    });
    console.log(`   状态: ${updateResult.status}`);
    console.log(`   耗时: ${updateResult.duration}ms`);
  }
}

async function testHealth() {
  console.log('\n\n❤️ 健康检查');
  console.log('='.repeat(50));
  
  const result = await measureRequest(`${BASE_URL}/api/health`);
  console.log(`   状态: ${result.status}`);
  console.log(`   耗时: ${result.duration}ms`);
  console.log(`   节点: ${result.region}`);
}

async function runAllTests() {
  console.log('🚀 Serverless API 性能测试');
  console.log(`目标: ${BASE_URL}`);
  console.log('开始时间:', new Date().toISOString());
  
  try {
    await testHealth();
    await testColdStart();
    await testCachePerformance();
    await testCRUD();
    
    console.log('\n\n✅ 所有测试完成!');
  } catch (error) {
    console.error('\n\n❌ 测试失败:', error.message);
    process.exit(1);
  }
}

runAllTests();
