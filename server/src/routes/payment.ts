import { Router } from 'express';
import axios from 'axios';
import { getSupabaseClient } from '../storage/database/supabase-client';
import {
  generate138PaySign,
  verify138PaySign,
  generateMchOrderNo,
  getReqTime,
} from '../services/pay138.service';

const router = Router();

// 138Pay 配置
const PAY138_CONFIG = {
  mchNo: process.env.PAY138_MCH_NO || '',
  appId: process.env.PAY138_APP_ID || '',
  key: process.env.PAY138_KEY || '',
  notifyUrl: `${process.env.EXPO_PUBLIC_BACKEND_BASE_URL || 'http://localhost:5000'}/api/v1/payment/138pay/notify`,
  returnUrl: `${process.env.EXPO_PUBLIC_BACKEND_BASE_URL || 'http://localhost:5000'}/payment/success`,
  apiUrl: 'https://138pay.vip/api/pay/unifiedOrder',
};

// 支付方式配置
const PAYMENT_WAYS = {
  // 支付宝
  ZFB_MIN: {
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
      notifyUrl: PAY138_CONFIG.notifyUrl,
      returnUrl: PAY138_CONFIG.returnUrl,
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
 * 138Pay 支付回调
 * POST /api/v1/payment/138pay/notify
 */
router.post('/138pay/notify', async (req, res) => {
  try {
    console.log('[支付回调] 收到 138Pay 回调:', req.body);

    // 解析 URL 编码的参数
    const params = req.body;

    // 验证签名
    if (!verify138PaySign(params, PAY138_CONFIG.key)) {
      console.error('[支付回调] 签名验证失败');
      return res.status(400).send('fail');
    }

    const { payOrderId, mchOrderNo, state, amount, wayCode, subject } = params;

    console.log('[支付回调] 订单信息:', { payOrderId, mchOrderNo, state, amount, wayCode });

    // 查询订单
    const client = getSupabaseClient();
    const { data: order, error: orderError } = await client
      .from('orders')
      .select('*')
      .eq('id', mchOrderNo)
      .single();

    if (orderError || !order) {
      console.error('[支付回调] 订单不存在:', mchOrderNo);
      return res.status(400).send('fail');
    }

    // 检查金额是否匹配（138Pay 返回的是分）
    const orderAmountInCents = Math.round(order.amount * 100);
    if (parseInt(amount) !== orderAmountInCents) {
      console.error('[支付回调] 金额不匹配:', amount, orderAmountInCents);
      return res.status(400).send('fail');
    }

    // 检查订单状态，避免重复处理
    if (order.status === 'paid') {
      console.log('[支付回调] 订单已处理，跳过');
      return res.send('success');
    }

    // 更新订单状态
    if (state === 2) {
      // 2 表示支付成功
      console.log('[支付回调] 订单支付成功，更新状态');

      const { error: updateError } = await client
        .from('orders')
        .update({
          status: 'paid',
          transaction_id: payOrderId,
          updated_at: new Date().toISOString(),
        })
        .eq('id', mchOrderNo);

      if (updateError) {
        console.error('[支付回调] 更新订单状态失败:', updateError);
        return res.status(500).send('fail');
      }

      // 更新用户订阅信息
      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + 1);

      const { error: userUpdateError } = await client
        .from('users')
        .update({
          subscription_type: order.subscription_type,
          subscription_expires_at: expiresAt.toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.user_id);

      if (userUpdateError) {
        console.error('[支付回调] 更新用户订阅失败:', userUpdateError);
      }

      console.log('[支付回调] 订单处理成功:', mchOrderNo);
    }

    // 返回 success 表示处理成功（必须是小写）
    res.send('success');
  } catch (error: any) {
    console.error('[支付回调] 处理失败:', error);
    res.status(500).send('fail');
  }
});

/**
 * 查询订单状态
 * GET /api/v1/payment/order/:orderId
 */
router.get('/order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const client = getSupabaseClient();

    const { data: order, error } = await client
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (error || !order) {
      return res.status(404).json({ error: '订单不存在' });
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
