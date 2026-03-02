import { Router } from 'express';
import axios from 'axios';
import { getSupabaseClient } from '../storage/database/supabase-client';
import {
  generate138PaySign,
  verify138PaySign,
  generateMchOrderNo,
  getReqTime,
  query138PayOrder,
} from '../services/pay138.service';

const router = Router();

// 138Pay 配置
const PAY138_CONFIG = {
  mchNo: process.env.PAY138_MCH_NO || '',
  appId: process.env.PAY138_APP_ID || '',
  key: process.env.PAY138_KEY || '',
  apiUrl: 'https://138pay.vip/api/pay/unifiedOrder',
};

// 支付方式配置
const PAYMENT_WAYS = {
  // 支付宝
  ZFB_MIN: {
    name: '支付宝扫码（小额）',
    icon: 'alipay',
    category: 'alipay',
  },
  ZFB_YS: {
    name: '支付宝扫码',
    icon: 'alipay',
    category: 'alipay',
  },
  ZFB_H5: {
    name: '支付宝 H5',
    icon: 'alipay',
    category: 'alipay',
  },
  ZFB_MAX: {
    name: '支付宝大额',
    icon: 'alipay',
    category: 'alipay',
  },
  // 微信
  WX_LITE: {
    name: '微信扫码',
    icon: 'wechat',
    category: 'wechat',
  },
  WX_NATIVE: {
    name: '微信原生',
    icon: 'wechat',
    category: 'wechat',
  },
};

/**
 * 创建支付订单
 * POST /api/v1/payment/create
 */
router.post('/create', async (req, res) => {
  try {
    const { userId, amount, productType, productName, wayCode = 'ZFB_MIN' } = req.body;

    console.log('[支付] 创建订单请求:', { userId, amount, productType, productName, wayCode });

    // 验证参数
    if (!userId || !amount || !productType || !productName) {
      return res.status(400).json({
        error: '缺少必要参数',
        required: ['userId', 'amount', 'productType', 'productName'],
      });
    }

    // 生成商户订单号
    const mchOrderNo = generateMchOrderNo(userId);
    const reqTime = getReqTime();

    // 订单金额转换为分（不带小数点）
    const amountInCents = Math.round(amount * 100);

    // 构建请求参数
    const params: any = {
      mchNo: PAY138_CONFIG.mchNo,
      appId: PAY138_CONFIG.appId,
      mchOrderNo: mchOrderNo,
      wayCode: wayCode,
      amount: amountInCents,
      currency: 'CNY',
      subject: productName,
      body: `保展AI助手-${productName}`,
      reqTime: reqTime,
      version: '1.0',
      signType: 'MD5',
    };

    // 生成签名
    const sign = generate138PaySign(params, PAY138_CONFIG.key);
    params.sign = sign;

    console.log('[支付] 138Pay 请求参数:', params);

    // 发起请求到 138Pay
    const response = await axios.post(PAY138_CONFIG.apiUrl, params, {
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('[支付] 138Pay 响应:', response.data);

    // 保存订单到数据库
    const client = getSupabaseClient();
    const { data: order, error: orderError } = await client
      .from('orders')
      .insert({
        id: mchOrderNo,
        user_id: userId,
        order_no: mchOrderNo,
        amount: amount,
        status: 'pending',
        payment_method: wayCode,
        product_type: productType,
        subscription_type: productType === 'individual' ? 'individual' : 'enterprise',
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (orderError) {
      console.error('[支付] 保存订单失败:', orderError);
      return res.status(500).json({ error: '保存订单失败' });
    }

    // 返回支付信息
    res.json({
      success: true,
      data: {
        orderId: mchOrderNo,
        ...response.data,
      },
    });
  } catch (error: any) {
    console.error('[支付] 创建订单失败:', error);
    res.status(500).json({
      error: error.message || '创建支付订单失败',
    });
  }
});

/**
 * 获取支付方式列表
 * GET /api/v1/payment/methods
 */
router.get('/methods', async (req, res) => {
  try {
    const methods = Object.entries(PAYMENT_WAYS).map(([code, info]) => ({
      code,
      name: info.name,
      icon: info.icon,
      category: info.category,
    }));

    // 按分类分组
    const grouped = methods.reduce((acc, method) => {
      if (!acc[method.category]) {
        acc[method.category] = [];
      }
      acc[method.category].push(method);
      return acc;
    }, {} as Record<string, typeof methods>);

    res.json({
      success: true,
      data: grouped,
    });
  } catch (error: any) {
    console.error('[支付] 获取支付方式失败:', error);
    res.status(500).json({ error: '获取支付方式失败' });
  }
});

/**
 * 查询订单状态（主动查询 138Pay）
 * GET /api/v1/payment/order/:orderId
 */
router.get('/order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const client = getSupabaseClient();

    // 查询订单
    const { data: order, error } = await client
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (error || !order) {
      return res.status(404).json({ error: '订单不存在' });
    }

    // 如果订单状态是 pending，主动查询 138Pay
    if (order.status === 'pending') {
      console.log('[支付] 订单待支付，查询 138Pay 订单状态:', orderId);

      try {
        const queryResult = await query138PayOrder(orderId);

        console.log('[支付] 138Pay 查询结果:', queryResult);

        // 138Pay 订单状态：
        // 0: 订单生成
        // 1: 支付中
        // 2: 支付成功
        // 3: 支付失败
        // 4: 已撤销
        // 5: 已退款
        // 6: 已关闭
        const state = queryResult.state;

        if (state === 2) {
          // 支付成功，更新订单状态
          console.log('[支付] 订单支付成功，更新状态:', orderId);

          await client
            .from('orders')
            .update({
              status: 'paid',
              transaction_id: queryResult.payOrderId,
              updated_at: new Date().toISOString(),
            })
            .eq('id', orderId);

          // 更新用户订阅信息
          const expiresAt = new Date();
          expiresAt.setMonth(expiresAt.getMonth() + 1);

          await client
            .from('users')
            .update({
              subscription_type: order.subscription_type,
              subscription_expires_at: expiresAt.toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', order.user_id);

          // 重新查询订单
          const { data: updatedOrder } = await client
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .single();

          return res.json({
            success: true,
            data: updatedOrder,
          });
        } else if (state === 3 || state === 4 || state === 6) {
          // 支付失败、已撤销、已关闭
          console.log('[支付] 订单失败/关闭:', orderId);

          await client
            .from('orders')
            .update({
              status: 'failed',
              updated_at: new Date().toISOString(),
            })
            .eq('id', orderId);

          // 重新查询订单
          const { data: updatedOrder } = await client
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .single();

          return res.json({
            success: true,
            data: updatedOrder,
          });
        }
      } catch (queryError) {
        console.error('[支付] 查询 138Pay 订单失败:', queryError);
        // 查询失败，返回本地订单状态
      }
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (error: any) {
    console.error('[支付] 查询订单失败:', error);
    res.status(500).json({ error: '查询订单失败' });
  }
});

export default router;
