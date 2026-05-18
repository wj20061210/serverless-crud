-- Supabase 数据库初始化脚本
-- 在 Supabase SQL Editor 中执行

-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- 启用 RLS (行级安全)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 创建匿名访问策略 (仅用于演示，生产环境应使用认证)
CREATE POLICY "Allow anonymous read" ON users
    FOR SELECT USING (true);

CREATE POLICY "Allow anonymous insert" ON users
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous update" ON users
    FOR UPDATE USING (true);

CREATE POLICY "Allow anonymous delete" ON users
    FOR DELETE USING (true);

-- 插入测试数据
INSERT INTO users (name, email) VALUES
    ('张三', 'zhangsan@example.com'),
    ('李四', 'lisi@example.com'),
    ('王五', 'wangwu@example.com');
