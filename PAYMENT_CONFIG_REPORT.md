# 支付配置验证报告

## 当前状态

✅ **后端服务运行正常**
- 服务地址: http://localhost:9091
- 健康检查: 通过
- 定时查单服务: 已启动

✅ **支付接口可用**
- 支付方式接口: 正常
- 支持支付方式:
  - 支付宝扫码 (ZFB_MIN)
  - 支付宝 H5 (ZFB_H5)
  - 支付宝大额 (ZFB_MAX)
  - 微信扫码 (WX_LITE)
  - 微信原生 (WX_NATIVE)

⚠️ **环境变量配置待确认**

## 环境变量检查

当前检测到的环境变量状态：
- PAY138_MCH_NO: 未在当前 shell 中检测到
- PAY138_APP_ID: 未在当前 shell 中检测到
- PAY138_KEY: 未在当前 shell 中检测到

**注意**: 如果您已经创建了 `.env` 文件，环境变量会在服务启动时自动加载，不会显示在当前 shell 中。

## 配置文件位置

请在以下位置创建 `.env` 文件：
```
/workspace/projects/server/.env
```

## 配置内容模板

```bash
# 138Pay 支付配置
PAY138_MCH_NO=你的商户号
PAY138_APP_ID=你的应用ID
PAY138_KEY=你的商户密钥
```

## 验证配置

### 方法 1: 查看服务日志

```bash
# 查看最新日志，确认服务启动时是否加载了环境变量
tail -f /app/work/logs/bypass/server.log
```

### 方法 2: 测试创建订单

创建一个测试订单来验证配置是否正确：

```bash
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

### 方法 3: 检查 .env 文件是否存在

```bash
ls -la /workspace/projects/server/.env
```

## 下一步

1. **如果还未配置**: 创建 `.env` 文件并填入你的 138Pay 配置信息
2. **如果已配置**: 确认 `.env` 文件位置正确，然后重启服务

### 重启服务命令

```bash
# 停止服务
pkill -f "pnpm run dev"

# 启动服务
cd /workspace/projects/server
NODE_ENV=development pnpm run dev
```

## 故障排查

### 问题 1: 创建订单时提示缺少必要参数

**可能原因**: 环境变量未正确加载

**解决方案**:
1. 确认 `.env` 文件存在且内容正确
2. 重启服务
3. 检查日志中是否有配置加载错误

### 问题 2: 签名验证失败

**可能原因**: 商户密钥配置错误

**解决方案**:
1. 检查 `.env` 文件中的 `PAY138_KEY` 是否正确
2. 确认密钥前后没有多余的空格
3. 尝试重新从 138Pay 商户后台复制密钥

### 问题 3: 查单接口失败

**可能原因**: 商户号或应用ID配置错误

**解决方案**:
1. 检查 `.env` 文件中的 `PAY138_MCH_NO` 和 `PAY138_APP_ID`
2. 登录 138Pay 商户后台确认信息是否正确
3. 确认账号状态是否正常

## 技术支持

如果遇到问题，请提供以下信息：
1. 服务日志: `/app/work/logs/bypass/server.log`
2. 错误信息截图
3. .env 文件内容（请隐藏密钥，只显示前5位和后5位）

---

**配置完成后，请重启服务使配置生效。**
