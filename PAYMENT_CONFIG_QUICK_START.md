# 支付配置快速指南

## ⚠️ 重要发现

刚才的测试显示：**环境变量尚未正确加载！**

测试结果：
- ❌ 138Pay 返回错误："商户号不能为空"
- ❌ 数据库错误：orders 表缺少 order_no 字段

## 解决步骤

### 第一步：创建 .env 文件

请在服务端目录创建 `.env` 文件：

```bash
cd /workspace/projects/server
cat > .env << 'EOF'
# 138Pay 支付配置
PAY138_MCH_NO=你的商户号
PAY138_APP_ID=你的应用ID
PAY138_KEY=你的商户密钥
EOF
```

**请将上面的 `你的商户号`、`你的应用ID`、`你的商户密钥` 替换为你从 138Pay 商户后台获取的真实信息。**

### 第二步：验证配置文件

```bash
# 检查文件是否创建成功
ls -la /workspace/projects/server/.env

# 查看文件内容（确认已填入配置）
cat /workspace/projects/server/.env
```

### 第三步：重启服务

```bash
# 停止当前服务
pkill -f "pnpm run dev"

# 等待2秒
sleep 2

# 启动服务（会自动加载 .env 文件）
cd /workspace/projects/server
NODE_ENV=development pnpm run dev
```

### 第四步：验证配置生效

等待服务启动后，运行以下命令验证：

```bash
# 再次测试创建订单
curl -X POST http://localhost:9091/api/v1/payment/create \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user-001",
    "amount": 0.01,
    "productType": "individual",
    "productName": "测试商品",
    "wayCode": "ZFB_MIN"
  }'
```

如果配置正确，应该会返回包含支付链接或二维码的响应，而不是"商户号不能为空"的错误。

## 如何获取配置信息

### 1. 商户号 (PAY138_MCH_NO)
1. 登录 138Pay 商户后台
2. 进入"商户信息"页面
3. 复制"商户号"字段
4. 格式示例：`M1621873433953`

### 2. 应用ID (PAY138_APP_ID)
1. 登录 138Pay 商户后台
2. 进入"应用管理"页面
3. 找到或创建你的应用
4. 复制"应用ID"字段
5. 格式示例：`60cc09bce4b0f1c0b83761c9`

### 3. 商户密钥 (PAY138_KEY)
1. 登录 138Pay 商户后台
2. 进入"API密钥"或"安全设置"页面
3. 复制"商户密钥"字段
4. ⚠️ 这是一个重要凭证，请妥善保管
5. 格式示例：`EWEFD123RGSRETYDFNGFGFGSHDFGH`

## 常见问题

### Q: 我已经配置好了，为什么还是提示"商户号不能为空"？
A: 请确认：
1. `.env` 文件是否存在于 `/workspace/projects/server/.env`
2. 文件内容格式是否正确（等号前后没有多余空格）
3. 是否已经重启服务
4. 查看服务日志确认配置是否加载：`tail -f /app/work/logs/bypass/server.log`

### Q: 配置文件创建后需要重启吗？
A: 是的！环境变量只在服务启动时加载，修改配置后必须重启服务才能生效。

### Q: 配置信息泄露了怎么办？
A: 请立即：
1. 登录 138Pay 商户后台重置密钥
2. 更新 `.env` 文件中的密钥
3. 重启服务
4. 检查是否有异常订单记录

## 测试账号说明

如果您还没有 138Pay 账号：
1. 访问 138Pay 官网注册商户账号
2. 完成实名认证和商户审核
3. 创建应用并获取 API 密钥
4. 配置支付方式（支付宝、微信等）

---

**配置完成后，请按照上述步骤验证配置是否生效。**
