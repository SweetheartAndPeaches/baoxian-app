import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client';
import { createAlipayOrder } from '../services/alipay.service';
import { createWechatOrder } from '../services/wechat.service';
import { notifyClients } from '../services/websocket.service';

const router = Router();

// 创建订单
router.post('/', async (req, res) => {
  try {
    const { userId, subscriptionType, amount, paymentMethod } = req.body;

    if (!userId || !subscriptionType || !amount) {
      return res.status(400).json({ error: 'userId、subscriptionType和amount不能为空' });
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
      paymentResult = { type: 'alipay', payUrl: alipayResult.payUrl };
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

    res.json({
      success: true,
      order,
      payment: paymentResult,
    });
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

// 获取单个订单详情
router.get('/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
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

    res.json({ order: data, payment: paymentResult });
  } catch (error: any) {
    console.error('Get order error:', error);
    res.status(500).json({ error: error.message || '获取订单详情失败' });
  }
});

// 更新订单状态（支付回调）
router.post('/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, transactionId } = req.body;
    const client = getSupabaseClient();

    // 更新订单状态
    const { data: order, error: updateError } = await client
      .from('orders')
      .update({ status, transaction_id: transactionId })
      .eq('id', orderId)
      .select()
      .single();

    if (updateError) throw updateError;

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

    res.json({ success: true, order });
  } catch (error: any) {
    console.error('Update order status error:', error);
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
