# 部署指南

## 前置要求

1. **Cloudflare 账号**: 注册并登录 [Cloudflare Dashboard](https://dash.cloudflare.com)
2. **Supabase 账号**: 注册并创建项目 [Supabase](https://supabase.com)
3. **GitHub 账号**: 用于 GitOps 自动化部署
4. **Node.js 18+**: 本地开发环境

## 第一步：配置 Supabase 数据库

1. 登录 Supabase Dashboard
2. 创建新项目
3. 打开 SQL Editor
4. 执行 [database/schema.sql](./database/schema.sql) 中的 SQL 脚本
5. 记录项目 URL 和 Anon Key (Settings > API)

## 第二步：配置 Cloudflare Workers

### 安装 Wrangler CLI

```bash
npm install -g wrangler
```

### 登录 Cloudflare

```bash
wrangler login
```

### 创建 Worker

```bash
# 项目已配置好 wrangler.toml，直接部署
wrangler deploy
```

### 设置环境变量

```bash
# 设置密钥 (加密存储)
wrangler secret put SUPABASE_URL
# 输入: https://your-project.supabase.co

wrangler secret put SUPABASE_ANON_KEY
# 输入: your-anon-key

# 设置普通变量
wrangler vars put CACHE_TTL=300
```

## 第三步：配置 GitHub Actions

### 创建 GitHub 仓库

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/your-username/serverless-crud.git
git push -u origin main
```

### 配置 GitHub Secrets

在 GitHub 仓库设置中添加以下 Secrets:

| Secret Name | Value |
|-------------|-------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API Token (Workers 编辑权限) |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Account ID |

### 获取 Cloudflare API Token

1. 访问 [Cloudflare API Tokens](https://dash.cloudflare.com/profile/api-tokens)
2. 点击 "Create Token"
3. 使用 "Edit Cloudflare Workers" 模板
4. 选择你的账号和区域
5. 创建并复制 Token

### 配置 GitHub Variables

在 GitHub 仓库设置中添加以下 Variables:

| Variable Name | Value |
|---------------|-------|
| `WORKER_URL` | 你的 Worker 地址 (如: https://serverless-crud.your-subdomain.workers.dev) |

## 第四步：验证部署

### 本地测试

```bash
# 启动本地开发服务器
npm run dev

# 在另一个终端运行测试
node scripts/performance-test.js
```

### 生产环境测试

```bash
# 设置环境变量后运行测试
export WORKER_URL=https://your-worker.your-subdomain.workers.dev
node scripts/performance-test.js
```

### 手动测试 API

```bash
# 健康检查
curl https://your-worker.your-subdomain.workers.dev/api/health

# 获取所有用户
curl https://your-worker.your-subdomain.workers.dev/api/users

# 创建用户
curl -X POST https://your-worker.your-subdomain.workers.dev/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"张三","email":"zhangsan@example.com"}'
```

## 故障排除

### 部署失败

1. 检查 `wrangler.toml` 配置是否正确
2. 确认 Cloudflare API Token 权限
3. 查看 GitHub Actions 日志

### 数据库连接失败

1. 确认 Supabase URL 和 Key 正确
2. 检查 Supabase 项目是否运行
3. 验证数据库表是否创建
4. 检查 RLS 策略配置

### 缓存不生效

1. 检查 CACHE_TTL 环境变量
2. 确认首次请求后缓存已写入
3. 查看响应头中的 X-Cache 字段

## 监控与日志

### 查看实时日志

```bash
wrangler tail
```

### 查看部署历史

```bash
wrangler deployments
```

### Cloudflare Analytics

访问 Cloudflare Dashboard > Workers & Pages > 你的 Worker > Analytics

## 更新部署

```bash
# 修改代码后提交
git add .
git commit -m "Update feature"
git push origin main

# GitHub Actions 会自动部署
```
