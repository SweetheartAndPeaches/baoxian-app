import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client';
import { createAlipayOrder } from '../services/alipay.service';
import { createWechatOrder } from '../services/wechat.service';
import { notifyClients } from '../services/websocket.service';
import { memoryCache } from '../services/cache.service';
import { rateLimiter, RATE_LIMIT_CONFIGS } from '../services/rateLimit.service';
import { duplicatePaymentGuard } from '../services/duplicatePayment.service';

const router = Router();

// 创建订单（带限流和防重复支付）
router.post('/', async (req, res) => {
  try {
    const { userId, subscriptionType, amount, paymentMethod } = req.body;

    if (!userId || !subscriptionType || !amount) {
      return res.status(400).json({ error: 'userId、subscriptionType和amount不能为空' });
    }

    // 限流检查：防止恶意创建订单
    const limitKey = `order_create:${userId}`;
    const limitResult = rateLimiter.check(limitKey, RATE_LIMIT_CONFIGS.ORDER_CREATE);

    if (!limitResult.allowed) {
      return res.status(429).json({
        error: '请求过于频繁，请稍后重试',
        retryAfter: Math.ceil((limitResult.resetTime - Date.now()) / 1000),
      });
    }

    // 检查是否有正在处理的订单
    const existingOrderKey = `pending_order:${userId}`;
    const existingOrderId = memoryCache.get<string>(existingOrderKey);

    if (existingOrderId) {
      // 检查该订单状态
      const client = getSupabaseClient();
      const { data: existingOrder } = await client
        .from('orders')
        .select('id, status, created_at')
        .eq('id', existingOrderId)
        .single();

      if (existingOrder && existingOrder.status === 'pending') {
        // 如果订单创建超过 5 分钟，允许创建新订单
        const orderAge = Date.now() - new Date(existingOrder.created_at).getTime();
        if (orderAge < 5 * 60 * 1000) {
          return res.status(409).json({
            error: '您有待支付的订单，请先完成或取消',
            orderId: existingOrder.id,
          });
        }
      }
    }

    const client = getSupabaseClient();

    // 创建订单
    const { data: order, error } = await client
      .from('orders')
      .insert({
        user_id: userId,
        subscription_type: subscriptionType,
        amount,
        payment_method: paymentMethod || 'alipay',
        status: 'pending',
      })
      .select()
      .single();

    if (error) throw error;

    // 缓存待支付订单 ID（5 分钟过期）
    memoryCache.set(existingOrderKey, order.id, 5 * 60);

    // 根据支付方式调用相应的支付接口
    let paymentResult = null;

    if (paymentMethod === 'alipay') {
      const alipayResult = await createAlipayOrder({
        orderId: order.id,
        amount: order.amount,
        subject: getSubscriptionName(subscriptionType) + '订阅',
        body: 'AI保险展业助手-' + getSubscriptionName(subscriptionType),
        userId: userId,
      });
      paymentResult = { type: 'alipay', payUrl: alipayResult.payUrl, orderStr: alipayResult.orderStr };
    } else if (paymentMethod === 'wechat') {
      const wechatResult = await createWechatOrder({
        orderId: order.id,
        amount: order.amount,
        description: getSubscriptionName(subscriptionType) + '订阅',
        userId: userId,
      });
      paymentResult = { type: 'wechat', codeUrl: wechatResult.codeUrl };
    } else {
      return res.status(400).json({ error: '不支持的支付方式' });
    }

    // 返回剩余请求次数
    const response = {
      success: true,
      order,
      payment: paymentResult,
      rateLimit: {
        remaining: limitResult.remaining,
        resetTime: limitResult.resetTime,
      },
    };

    res.json(response);
  } catch (error: any) {
    console.error('Create order error:', error);
    res.status(500).json({ error: error.message || '创建订单失败' });
  }
});

// 获取订阅名称
function getSubscriptionName(type: string): string {
  switch (type) {
    case 'personal':
      return '个人版';
    case 'enterprise':
      return '企业版';
    default:
      return type;
  }
}

// 获取单个订单详情（带缓存）
router.get('/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;

    // 限流检查
    const limitKey = `order_query:${req.ip || 'anonymous'}`;
    const limitResult = rateLimiter.check(limitKey, RATE_LIMIT_CONFIGS.ORDER_QUERY);

    if (!limitResult.allowed) {
      return res.status(429).json({
        error: '查询过于频繁，请稍后重试',
        retryAfter: Math.ceil((limitResult.resetTime - Date.now()) / 1000),
      });
    }

    // 尝试从缓存获取订单数据（缓存 10 秒）
    const cacheKey = `order_detail:${orderId}`;
    const cachedOrder: any = memoryCache.get(cacheKey);

    if (cachedOrder) {
      console.log(`缓存命中: ${orderId}`);
      return res.json({
        order: cachedOrder,
        payment: cachedOrder.paymentData || null,
        cached: true,
      });
    }

    const client = getSupabaseClient();

    const { data, error } = await client
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ error: '订单不存在' });
    }

    // 如果订单状态为 pending，生成支付链接
    let paymentResult = null;
    if (data.status === 'pending') {
      if (data.payment_method === 'alipay') {
        const alipayResult = await createAlipayOrder({
          orderId: data.id,
          amount: data.amount,
          subject: getSubscriptionName(data.subscription_type) + '订阅',
          body: 'AI保险展业助手-' + getSubscriptionName(data.subscription_type),
          userId: data.user_id,
        });
        paymentResult = { type: 'alipay', payUrl: alipayResult.payUrl, orderStr: alipayResult.orderStr };
      } else if (data.payment_method === 'wechat') {
        const wechatResult = await createWechatOrder({
          orderId: data.id,
          amount: data.amount,
          description: getSubscriptionName(data.subscription_type) + '订阅',
          userId: data.user_id,
        });
        paymentResult = { type: 'wechat', codeUrl: wechatResult.codeUrl };
      }
    }

    // 缓存订单数据（10 秒过期）
    const orderWithPayment = {
      ...data,
      paymentData: paymentResult,
    };
    memoryCache.set(cacheKey, orderWithPayment, 10);

    res.json({
      order: data,
      payment: paymentResult,
      cached: false,
    });
  } catch (error: any) {
    console.error('Get order error:', error);
    res.status(500).json({ error: error.message || '获取订单详情失败' });
  }
});

// 更新订单状态（支付回调，带防重复支付）
router.post('/:orderId/status', async (req, res) => {
  const { orderId } = req.params;

  try {
    const { status, transactionId } = req.body;
    const client = getSupabaseClient();

    // 防重复支付检查
    if (status === 'paid') {
      const allowed = duplicatePaymentGuard.tryLock(orderId, 'system');
      if (!allowed) {
        console.log(`订单 ${orderId} 正在处理中，拒绝重复支付`);
        return res.status(409).json({
          error: '订单正在处理中，请勿重复支付',
          orderId,
        });
      }
    }

    // 查询当前订单状态
    const { data: currentOrder } = await client
      .from('orders')
      .select('id, status, user_id')
      .eq('id', orderId)
      .single();

    if (!currentOrder) {
      duplicatePaymentGuard.release(orderId);
      return res.status(404).json({ error: '订单不存在' });
    }

    // 如果订单已经支付成功，直接返回
    if (currentOrder.status === 'paid') {
      duplicatePaymentGuard.release(orderId);
      return res.status(400).json({ error: '订单已支付，请勿重复支付' });
    }

    // 更新订单状态
    const { data: order, error: updateError } = await client
      .from('orders')
      .update({ status, transaction_id: transactionId })
      .eq('id', orderId)
      .select()
      .single();

    if (updateError) {
      duplicatePaymentGuard.release(orderId);
      throw updateError;
    }

    // 清除缓存
    memoryCache.delete(`order_detail:${orderId}`);
    memoryCache.delete(`pending_order:${order.user_id}`);

    // 如果支付成功，更新用户订阅信息
    if (status === 'paid') {
      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + 1); // 一个月后过期

      await client
        .from('users')
        .update({
          subscription_type: order.subscription_type,
          subscription_expires_at: expiresAt.toISOString(),
        })
        .eq('id', order.user_id);

      // 通过 WebSocket 通知客户端
      notifyClients(order.user_id, {
        type: 'payment_success',
        orderId: order.id,
        subscriptionType: order.subscription_type,
        expiresAt: expiresAt.toISOString(),
      });
    } else if (status === 'cancelled' || status === 'failed') {
      // 通知客户端支付失败
      notifyClients(order.user_id, {
        type: 'payment_failed',
        orderId: order.id,
        status,
      });
    }

    // 释放支付锁
    duplicatePaymentGuard.release(orderId);

    res.json({ success: true, order });
  } catch (error: any) {
    console.error('Update order status error:', error);
    // 确保释放锁
    duplicatePaymentGuard.release(orderId);
    res.status(500).json({ error: error.message || '更新订单状态失败' });
  }
});

// 获取用户订单列表
router.get('/user/:userId/orders', async (req, res) => {
  try {
    const { userId } = req.params;
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ orders: data });
  } catch (error: any) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: error.message || '获取订单列表失败' });
  }
});

export default router;
