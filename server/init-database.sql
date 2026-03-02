-- ========================================
-- 保展AI助手 - 数据库初始化脚本
-- ========================================
-- 使用方法：
-- 1. 在 Supabase 控制台的 SQL Editor 中执行
-- 2. 或使用 psql 命令行执行
-- ========================================

-- ========================================
-- 1. 创建用户表
-- ========================================
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(255) PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    subscription_type VARCHAR(50) DEFAULT 'free',
    subscription_start_date TIMESTAMP,
    subscription_end_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 2. 创建场景表
-- ========================================
CREATE TABLE IF NOT EXISTS scenarios (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    content TEXT,
    is_premium BOOLEAN DEFAULT FALSE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 3. 创建模板表
-- ========================================
CREATE TABLE IF NOT EXISTS templates (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    type VARCHAR(100) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(100),
    is_premium BOOLEAN DEFAULT FALSE,
    usage_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 4. 创建收藏表
-- ========================================
CREATE TABLE IF NOT EXISTS favorites (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    item_type VARCHAR(50) NOT NULL, -- 'scenario' 或 'template'
    item_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ========================================
-- 5. 创建订单表
-- ========================================
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    order_no VARCHAR(100) UNIQUE NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending', -- pending, paid, cancelled, expired
    payment_method VARCHAR(50),
    product_type VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    paid_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ========================================
-- 6. 创建内容表
-- ========================================
CREATE TABLE IF NOT EXISTS content (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'video', 'poster', 'copy', 'script'
    title VARCHAR(200),
    content TEXT,
    file_url TEXT,
    thumbnail_url TEXT,
    status VARCHAR(50) DEFAULT 'completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ========================================
-- 7. 创建索引
-- ========================================
-- 用户表索引
CREATE INDEX IF NOT EXISTS idx_users_subscription_type ON users(subscription_type);

-- 场景表索引
CREATE INDEX IF NOT EXISTS idx_scenarios_category ON scenarios(category);
CREATE INDEX IF NOT EXISTS idx_scenarios_is_premium ON scenarios(is_premium);

-- 模板表索引
CREATE INDEX IF NOT EXISTS idx_templates_type ON templates(type);
CREATE INDEX IF NOT EXISTS idx_templates_category ON templates(category);

-- 收藏表索引
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_item_type ON favorites(item_type);

-- 订单表索引
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_order_no ON orders(order_no);

-- 内容表索引
CREATE INDEX IF NOT EXISTS idx_content_user_id ON content(user_id);
CREATE INDEX IF NOT EXISTS idx_content_type ON content(type);

-- ========================================
-- 8. 插入演示数据
-- ========================================

-- 演示用户
INSERT INTO users (id, username, subscription_type) VALUES
('demo-user-123', '演示用户', 'free')
ON CONFLICT (id) DO NOTHING;

-- 场景数据
INSERT INTO scenarios (title, category, description, content, is_premium, sort_order) VALUES
('保险产品介绍', 'product', '如何向客户介绍保险产品', '...', false, 1),
('客户异议处理', 'objection', '处理客户常见异议的技巧', '...', true, 2),
('需求分析', 'analysis', '深入挖掘客户的真实需求', '...', false, 3),
('方案呈现', 'presentation', '专业的方案呈现技巧', '...', true, 4),
('促成成交', 'closing', '提高成交率的技巧', '...', false, 5)
ON CONFLICT DO NOTHING;

-- 模板数据
INSERT INTO templates (title, type, content, category, is_premium) VALUES
('保险朋友圈文案', 'wechat', '...', 'copy', false),
('保险海报模板', 'poster', '...', 'visual', false),
('视频脚本模板', 'script', '...', 'video', true),
('小红书种草文案', 'xiaohongshu', '...', 'copy', false)
ON CONFLICT DO NOTHING;

-- ========================================
-- 完成
-- ========================================
-- 数据库初始化完成！
-- 你可以在 Supabase 控制台查看创建的表和数据
