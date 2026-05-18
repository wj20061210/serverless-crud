# Serverless CRUD API - 边缘计算实战

[![Deploy to Cloudflare Workers](https://github.com/your-username/serverless-crud/actions/workflows/deploy.yml/badge.svg)](https://github.com/your-username/serverless-crud/actions/workflows/deploy.yml)

一个基于 Cloudflare Workers 的 Serverless CRUD 应用，展示了边缘计算的核心概念和最佳实践。

## 🎯 项目概述

本项目实现了完整的用户管理 CRUD API，部署在全球 300+ 边缘节点上，利用边缘缓存策略实现近乎 0ms 的响应延迟。

### 核心特性

- ⚡ **边缘计算**: 代码运行在距离用户最近的 V8 Isolate 环境中
- 🔄 **完整 CRUD**: 创建、读取、更新、删除用户数据
- 💾 **边缘缓存**: 内存级缓存减少数据库查询
- 🚀 **GitOps 自动化**: 推送即部署的 CI/CD 流程
- 📊 **性能监控**: 冷启动与热请求耗时分析

## 🏗️ 架构设计

```
┌─────────────────────────────────────────────────────────────┐
│                        用户请求                              │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              Cloudflare Global Network                       │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐        │
│  │  北京   │  │  东京   │  │  伦敦   │  │  硅谷   │        │
│  │ Edge    │  │ Edge    │  │ Edge    │  │ Edge    │        │
│  │ Node    │  │ Node    │  │ Node    │  │ Node    │        │
│  └────┬────┘  └────┬────┘  └────┬────┘  └────┬────┘        │
│       │            │            │            │              │
│       └────────────┴────────────┴────────────┘              │
│                    V8 Isolate Runtime                        │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    边缘缓存层 (Memory Cache)                  │
└────────────────────┬────────────────────────────────────────┘
                     │ Cache Miss
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              Supabase PostgreSQL (云端数据库)                 │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 快速开始

### 前置要求

- Node.js 18+
- Cloudflare 账号
- Supabase 账号

### 本地开发

```bash
# 克隆项目
git clone https://github.com/your-username/serverless-crud.git
cd serverless-crud

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入你的 Supabase 配置

# 启动开发服务器
npm run dev
```

### 部署

```bash
# 部署到 Cloudflare Workers
npm run deploy

# 或者使用 GitHub Actions 自动部署
# 推送代码到 main 分支即可触发自动部署
git push origin main
```

## 📡 API 接口

### 健康检查
```http
GET /api/health
```

### 获取所有用户
```http
GET /api/users
```

**响应示例:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "张三",
      "email": "zhangsan@example.com",
      "created_at": "2024-01-15T10:30:00Z",
      "updated_at": "2024-01-15T10:30:00Z"
    }
  ],
  "source": "cache",
  "region": "HKG"
}
```

### 获取单个用户
```http
GET /api/users/:id
```

### 创建用户
```http
POST /api/users
Content-Type: application/json

{
  "name": "李四",
  "email": "lisi@example.com"
}
```

### 更新用户
```http
PUT /api/users/:id
Content-Type: application/json

{
  "name": "李四(已更新)",
  "email": "lisi.new@example.com"
}
```

### 删除用户
```http
DELETE /api/users/:id
```

### 性能分析
```http
GET /api/performance
```

## 🌍 全球访问测速

| 地区 | 延迟 (Cache Hit) | 延迟 (Cache Miss) | 边缘节点 |
|------|-----------------|-------------------|----------|
| 北京 | ~5ms | ~150ms | PEK |
| 上海 | ~5ms | ~120ms | SHA |
| 东京 | ~8ms | ~80ms | NRT |
| 新加坡 | ~10ms | ~100ms | SIN |
| 伦敦 | ~15ms | ~200ms | LHR |
| 纽约 | ~20ms | ~180ms | JFK |
| 硅谷 | ~25ms | ~50ms | SJC |

> 注：实际延迟取决于网络状况和数据库位置

## 🧊 冷启动分析

### 什么是冷启动？

在 Serverless 架构中，冷启动是指函数在一段时间未被调用后，需要重新初始化运行环境的过程。Cloudflare Workers 使用 V8 Isolate 技术，冷启动时间通常在 **0-5ms** 之间。

### 性能对比

| 指标 | 冷启动 | 热请求 | 边缘缓存 |
|------|--------|--------|----------|
| 响应时间 | 50-200ms | 5-20ms | <5ms |
| 内存占用 | 初始加载 | 已分配 | 内存中 |
| 数据库连接 | 新建 | 复用 | 无 |

### 优化策略

1. **保持函数热度**: 使用定时任务定期调用
2. **边缘缓存**: 缓存频繁访问的数据
3. **连接池**: 复用数据库连接
4. **轻量级依赖**: 减少初始化时间

## 📊 Serverless vs 传统部署

| 特性 | Serverless (Cloudflare Workers) | 传统 Jar 包部署 |
|------|----------------------------------|-----------------|
| **弹性伸缩** | ⚡ 自动，毫秒级 | 🐌 手动/分钟级 |
| **运维成本** | 零运维 | 需要运维团队 |
| **全球部署** | 🌍 自动 300+ 节点 | 需手动配置 CDN |
| **冷启动** | ~0-5ms | ~几秒到几十秒 |
| **计费模式** | 按请求数计费 | 按服务器资源计费 |
| **扩展上限** | 几乎无限 | 受限于物理服务器 |

### 弹性伸缩的本质优势

**传统部署:**
```
流量激增 → 人工监控告警 → 手动扩容 → 购买服务器 → 配置环境 → 部署应用
(整个过程可能需要数小时甚至数天)
```

**Serverless:**
```
流量激增 → 自动水平扩展 → 请求分配到更多边缘节点
(整个过程在毫秒级完成，用户无感知)
```

Serverless 的弹性伸缩是**事件驱动**的，每个请求都可以由独立的实例处理，理论上可以无限水平扩展。而传统部署需要预先规划容量，扩容过程涉及资源采购、环境配置等耗时操作。

## 🔧 技术栈

- **运行时**: Cloudflare Workers (V8 Isolate)
- **数据库**: Supabase PostgreSQL
- **缓存**: 内存缓存 + Cloudflare Cache API
- **CI/CD**: GitHub Actions
- **语言**: TypeScript

## 📝 环境变量配置

在 Cloudflare Dashboard 或使用 Wrangler CLI 设置以下密钥：

```bash
# 设置环境变量
wrangler secret put SUPABASE_URL
wrangler secret put SUPABASE_ANON_KEY

# 设置普通变量
wrangler vars put CACHE_TTL=300
```

## 🔒 安全考虑

- 所有数据库连接使用 SSL/TLS 加密
- API 密钥通过环境变量管理，不提交到代码库
- 支持 CORS 跨域配置
- 输入数据验证防止注入攻击

## 📈 监控与日志

```bash
# 查看实时日志
wrangler tail

# 查看性能指标
wrangler deployments
```

## 📚 学习资源

- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
- [V8 Isolate 架构](https://v8.dev/docs/isolates)
- [Supabase 文档](https://supabase.com/docs)
- [Serverless 最佳实践](https://serverless-stack.com/)

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License
