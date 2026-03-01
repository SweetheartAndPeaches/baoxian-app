import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client';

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

    // TODO: 调用支付接口（微信/支付宝）
    // 这里暂时返回模拟的支付信息
    res.json({
      success: true,
      order,
      paymentUrl: `https://pay.example.com/order/${order.id}`,
    });
  } catch (error: any) {
    console.error('Create order error:', error);
    res.status(500).json({ error: error.message || '创建订单失败' });
  }
});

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

    res.json({ order: data });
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
