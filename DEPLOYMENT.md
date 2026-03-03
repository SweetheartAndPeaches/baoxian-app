# 保展AI助手 - 生产环境部署指南

## 📋 前置要求

- 服务器：Linux（推荐 Ubuntu 20.04+）
- Node.js：18.x 或 20.x（推荐 20.x）
- 包管理器：pnpm 8.x+
- Nginx：1.18+
- PM2：5.x+
- 数据库：Supabase PostgreSQL
- 对象存储：S3 兼容存储服务

## 🚀 快速开始

### 1. 克隆代码

```bash
git clone <your-repo-url>
cd baozhan-ai-assistant
```

### 2. 安装 Node.js 和 pnpm

```bash
# 安装 Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装 pnpm
npm install -g pnpm
```

### 3. 配置环境变量

```bash
# 复制环境变量模板
cp server/.env.production.example server/.env.production
cp client/.env.production.example client/.env.production

# 编辑环境变量，填入实际配置
vim server/.env.production
vim client/.env.production
```

**必须配置的变量：**

**后端 (`server/.env.production`)：**
- `COZE_SUPABASE_URL` - Supabase 项目 URL
- `COZE_SUPABASE_ANON_KEY` - Supabase 匿名密钥
- `COZE_BUCKET_ENDPOINT_URL` - 对象存储端点 URL
- `COZE_BUCKET_NAME` - 存储桶名称

**前端 (`client/.env.production`)：**
- `EXPO_PUBLIC_BACKEND_BASE_URL` - 后端 API 地址

### 4. 安装依赖并构建

```bash
# 安装后端依赖
cd server
pnpm install

# 构建后端
pnpm run build

# 安装前端依赖
cd ../client
npx expo install

# 构建前端（Web）
npx expo build:web
```

### 5. 启动服务

```bash
# 使用 PM2 启动后端服务
cd server
pm2 start dist/index.js --name baozhan-api --env production

# 设置开机自启
pm2 startup
pm2 save
```

### 6. 配置 Nginx

创建 Nginx 配置文件：

```bash
sudo vim /etc/nginx/sites-available/baozhan-ai-assistant
```

粘贴以下配置：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /path/to/baozhan-ai-assistant/client/web-build;
        try_files $uri $uri/ /index.html;
    }

    # 后端 API
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket 支持
    location /ws {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

启用配置：

```bash
sudo ln -s /etc/nginx/sites-available/baozhan-ai-assistant /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 7. 配置 HTTPS

```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx

# 获取免费证书
sudo certbot --nginx -d your-domain.com

# 证书自动续期
sudo certbot renew --dry-run
```

## 🔧 数据库初始化

如果 Supabase 数据库为空，需要初始化基础表和数据：

### 方法一：使用 Supabase 控制台

1. 登录 Supabase 控制台
2. 进入 SQL Editor
3. 执行以下 SQL 脚本

### 方法二：使用 psql 命令行

```bash
# 连接到 Supabase 数据库
psql -h your-project.supabase.co -U postgres -d postgres

# 执行初始化脚本
\i init-database.sql
```

**表结构清单：**
- `users` - 用户信息
- `orders` - 订单记录
- `scenarios` - 场景库
- `templates` - 模板库
- `favorites` - 收藏记录
- `content` - 内容记录

## 📊 监控与日志

### 查看服务状态

```bash
# 查看所有服务
pm2 list

# 查看 API 服务状态
pm2 show baozhan-api

# 查看实时日志
pm2 logs baozhan-api --lines 100
```

### 配置日志轮转

```bash
sudo vim /etc/logrotate.d/baozhan-api
```

添加以下内容：

```
/path/to/server/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    copytruncate
}
```

## 🔒 安全加固

### 1. 防火墙配置

```bash
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
sudo ufw status
```

### 2. 限制 SSH 访问

```bash
# 禁用 root 登录
sudo vim /etc/ssh/sshd_config
# 修改：PermitRootLogin no

# 禁用密码登录，只允许密钥
# 修改：PasswordAuthentication no

# 重启 SSH 服务
sudo systemctl restart sshd
```

### 3. 定期更新系统

```bash
sudo apt update
sudo apt upgrade -y
```

## 🔄 CI/CD 配置

### GitHub Actions 自动部署

创建 `.github/workflows/deploy.yml`：

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'

      - name: Install pnpm
        run: npm install -g pnpm

      - name: Install dependencies
        run: |
          cd server && pnpm install
          cd ../client && npx expo install

      - name: Build
        run: |
          cd server && pnpm run build
          cd ../client && npx expo build:web

      - name: Deploy to server
        uses: easingthemes/ssh-deploy@v2
        env:
          SSH_PRIVATE_KEY: ${{ secrets.SSH_PRIVATE_KEY }}
          REMOTE_HOST: ${{ secrets.REMOTE_HOST }}
          REMOTE_USER: ${{ secrets.REMOTE_USER }}
          TARGET: /var/www/baozhan-ai-assistant
```

## 🐛 故障排查

### 服务无法启动

```bash
# 查看错误日志
pm2 logs baozhan-api --err

# 检查端口占用
sudo lsof -i :5000

# 检查环境变量
cat server/.env.production
```

### 数据库连接失败

```bash
# 测试数据库连接
psql -h $COZE_SUPABASE_URL -U postgres

# 检查 Supabase 项目状态
# 登录 Supabase 控制台查看
```

### 对象存储上传失败

```bash
# 检查对象存储配置
echo $COZE_BUCKET_ENDPOINT_URL
echo $COZE_BUCKET_NAME

# 测试上传权限
# 使用 AWS CLI 测试
aws s3 ls s3://$COZE_BUCKET_NAME
```

## 📝 维护计划

### 日常维护

- [ ] 每日检查服务状态
- [ ] 每日备份数据库
- [ ] 每周检查磁盘空间
- [ ] 每月更新依赖包
- [ ] 每季度审查安全日志

### 备份策略

```bash
# 数据库备份（每天凌晨 2 点）
0 2 * * * pg_dump -U $DB_USER -d $DB_NAME > /backup/db_$(date +\%Y\%m\%d).sql

# 保留最近 7 天的备份
find /backup -name "db_*.sql" -mtime +7 -delete
```

## 📞 技术支持

如遇问题，请联系技术支持团队或查阅以下资源：

- [Expo 官方文档](https://docs.expo.dev/)
- [Supabase 文档](https://supabase.com/docs)
- [Node.js 文档](https://nodejs.org/docs)
- [PM2 文档](https://pm2.keymetrics.io/docs/)

---

**祝部署顺利！🎉**
