import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client';
import { verifyAlipayNotify, queryAlipayOrder } from '../services/alipay.service';
import { verifyWechatNotify, queryWechatOrder } from '../services/wechat.service';

const router = Router();

// 支付宝支付回调
router.post('/alipay/notify', async (req, res) => {
  try {
    console.log('收到支付宝回调:', req.body);

    // 验证签名
    if (!verifyAlipayNotify(req.body)) {
      console.error('支付宝回调签名验证失败');
      return res.status(400).send('fail');
    }

    const { out_trade_no, trade_status, total_amount, trade_no } = req.body;

    // 获取订单信息
    const client = getSupabaseClient();
    const { data: order, error } = await client
      .from('orders')
      .select('*')
      .eq('id', out_trade_no)
      .single();

    if (error || !order) {
      console.error('订单不存在:', out_trade_no);
      return res.status(400).send('fail');
    }

    // 检查金额是否匹配
    if (parseFloat(total_amount) !== order.amount) {
      console.error('金额不匹配:', total_amount, order.amount);
      return res.status(400).send('fail');
    }

    // 更新订单状态
    if (trade_status === 'TRADE_SUCCESS' || trade_status === 'TRADE_FINISHED') {
      await client
        .from('orders')
        .update({
          status: 'paid',
          transaction_id: trade_no,
        })
        .eq('id', out_trade_no);

      // 更新用户订阅信息
      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + 1);

      await client
        .from('users')
        .update({
          subscription_type: order.subscription_type,
          subscription_expires_at: expiresAt.toISOString(),
        })
        .eq('id', order.user_id);

      console.log('订单支付成功:', out_trade_no);
    }

    res.send('success');
  } catch (error: any) {
    console.error('支付宝回调处理失败:', error);
    res.status(500).send('fail');
  }
});

// 微信支付回调
router.post('/wechat/notify', async (req, res) => {
  try {
    console.log('收到微信支付回调:', req.body);

    // 验证签名
    const { signature, timestamp, nonce } = req.headers;
    if (!verifyWechatNotify(req.body, signature as string, timestamp as string, nonce as string)) {
      console.error('微信支付回调签名验证失败');
      return res.status(400).json({ code: 'FAIL', message: '签名验证失败' });
    }

    const { out_trade_no, trade_state, transaction_id, amount } = req.body;

    // 获取订单信息
    const client = getSupabaseClient();
    const { data: order, error } = await client
      .from('orders')
      .select('*')
      .eq('id', out_trade_no)
      .single();

    if (error || !order) {
      console.error('订单不存在:', out_trade_no);
      return res.status(400).json({ code: 'FAIL', message: '订单不存在' });
    }

    // 检查金额是否匹配（微信支付金额单位为分）
    const orderAmountInCents = Math.round(order.amount * 100);
    if (amount.total !== orderAmountInCents) {
      console.error('金额不匹配:', amount.total, orderAmountInCents);
      return res.status(400).json({ code: 'FAIL', message: '金额不匹配' });
    }

    // 更新订单状态
    if (trade_state === 'SUCCESS') {
      await client
        .from('orders')
        .update({
          status: 'paid',
          transaction_id: transaction_id,
        })
        .eq('id', out_trade_no);

      // 更新用户订阅信息
      const expiresAt = new Date();
      expiresAt.setMonth(expiresAt.getMonth() + 1);

      await client
        .from('users')
        .update({
          subscription_type: order.subscription_type,
          subscription_expires_at: expiresAt.toISOString(),
        })
        .eq('id', order.user_id);

      console.log('订单支付成功:', out_trade_no);
    }

    res.json({ code: 'SUCCESS', message: '成功' });
  } catch (error: any) {
    console.error('微信支付回调处理失败:', error);
    res.status(500).json({ code: 'FAIL', message: '处理失败' });
  }
});

export default router;
