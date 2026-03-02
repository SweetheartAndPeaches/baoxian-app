#!/bin/bash

echo "========================================="
echo "138Pay 支付配置验证工具"
echo "========================================="
echo ""

# 检查环境变量
echo "1. 检查环境变量配置..."
if [ -z "$PAY138_MCH_NO" ]; then
  echo "❌ PAY138_MCH_NO 未配置"
else
  echo "✅ PAY138_MCH_NO: ${PAY138_MCH_NO:0:10}***"
fi

if [ -z "$PAY138_APP_ID" ]; then
  echo "❌ PAY138_APP_ID 未配置"
else
  echo "✅ PAY138_APP_ID: ${PAY138_APP_ID:0:10}***"
fi

if [ -z "$PAY138_KEY" ]; then
  echo "❌ PAY138_KEY 未配置"
else
  echo "✅ PAY138_KEY: ${PAY138_KEY:0:5}***${PAY138_KEY: -5}"
fi
echo ""

# 测试健康检查
echo "2. 测试后端服务..."
HEALTH_CHECK=$(curl -s http://localhost:9091/api/v1/health)
if echo "$HEALTH_CHECK" | grep -q '"status":"ok"'; then
  echo "✅ 后端服务运行正常"
else
  echo "❌ 后端服务异常: $HEALTH_CHECK"
fi
echo ""

# 测试支付方式接口
echo "3. 测试支付方式接口..."
METHODS_RESPONSE=$(curl -s http://localhost:9091/api/v1/payment/methods)
if echo "$METHODS_RESPONSE" | grep -q '"success":true'; then
  echo "✅ 支付方式接口正常"
  echo "   支持的支付方式:"
  echo "$METHODS_RESPONSE" | grep -o '"name":"[^"]*"' | head -5
else
  echo "❌ 支付方式接口异常: $METHODS_RESPONSE"
fi
echo ""

echo "========================================="
echo "验证完成！"
echo "========================================="
