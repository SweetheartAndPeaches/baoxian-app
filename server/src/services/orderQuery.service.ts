import cron from 'node-cron';
import { getSupabaseClient } from '../storage/database/supabase-client';
import { query138PayOrder } from './pay138.service';

/**
 * 查询订单状态并更新
 * @param orderId 订单 ID
 */
async function checkOrderStatus(orderId: string) {
  try {
    console.log('[定时查单] 查询订单:', orderId);

    // 查询本地订单
    const client = getSupabaseClient();
    const { data: order } = await client
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (!order) {
      console.log('[定时查单] 订单不存在:', orderId);
      return;
    }

    // 如果订单已经不是 pending 状态，跳过
    if (order.status !== 'pending') {
      console.log('[定时查单] 订单已处理:', orderId, order.status);
      return;
    }

    // 调用 138Pay 查单接口
    const queryResult = await query138PayOrder(orderId);

    console.log('[定时查单] 查询结果:', queryResult);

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
      console.log('[定时查单] 订单支付成功，更新状态:', orderId);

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

      console.log('[定时查单] 订单处理完成:', orderId);
    } else if (state === 3 || state === 4 || state === 6) {
      // 支付失败、已撤销、已关闭
      console.log('[定时查单] 订单失败/关闭:', orderId);

      await client
        .from('orders')
        .update({
          status: 'failed',
          updated_at: new Date().toISOString(),
        })
        .eq('id', orderId);

      console.log('[定时查单] 订单状态已更新:', orderId);
    }
  } catch (error) {
    console.error('[定时查单] 处理订单失败:', orderId, error);
  }
}

/**
 * 查询所有未支付订单
 */
async function checkPendingOrders() {
  try {
    console.log('[定时查单] 开始查询未支付订单');

    const client = getSupabaseClient();

    // 查询创建时间在 24 小时内的未支付订单
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const { data: orders, error } = await client
      .from('orders')
      .select('id')
      .eq('status', 'pending')
      .gte('created_at', twentyFourHoursAgo);

    if (error) {
      console.error('[定时查单] 查询订单失败:', error);
      return;
    }

    if (!orders || orders.length === 0) {
      console.log('[定时查单] 没有未支付订单');
      return;
    }

    console.log(`[定时查单] 发现 ${orders.length} 个未支付订单`);

    // 逐个查询订单状态
    for (const order of orders) {
      await checkOrderStatus(order.id);
    }

    console.log('[定时查单] 查询完成');
  } catch (error) {
    console.error('[定时查单] 查询未支付订单失败:', error);
  }
}

/**
 * 启动定时查单服务
 * 每 1 分钟执行一次
 */
export function startOrderQueryService() {
  console.log('[定时查单] 启动定时查单服务（每 1 分钟执行一次）');

  // 每分钟执行一次
  cron.schedule('* * * * *', () => {
    checkPendingOrders();
  });

  // 启动时立即执行一次
  checkPendingOrders();
}
