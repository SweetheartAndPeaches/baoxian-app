import cron from 'node-cron';
import { getSupabaseClient } from '../storage/database/supabase-client';
import { notifyClients } from './websocket.service';

// 订单超时时间（分钟）
const ORDER_TIMEOUT_MINUTES = 15;

/**
 * 检查并取消超时订单
 */
async function checkAndCancelExpiredOrders() {
  try {
    const client = getSupabaseClient();
    const now = new Date();
    const expiredTime = new Date(now.getTime() - ORDER_TIMEOUT_MINUTES * 60 * 1000);

    // 查询所有未支付且超过超时时间的订单
    const { data: orders, error } = await client
      .from('orders')
      .select('*')
      .eq('status', 'pending')
      .lt('created_at', expiredTime.toISOString());

    if (error) {
      console.error('查询超时订单失败:', error);
      return;
    }

    if (!orders || orders.length === 0) {
      // 没有超时订单，不打印日志以减少日志量
      return;
    }

    console.log(`开始检查超时订单，发现 ${orders.length} 个超时订单，开始取消...`);

    // 取消所有超时订单
    for (const order of orders) {
      try {
        await client
          .from('orders')
          .update({
            status: 'cancelled',
          })
          .eq('id', order.id);

        console.log(`订单 ${order.id} 已自动取消`);

        // 通知用户订单已取消
        notifyClients(order.user_id, {
          type: 'order_cancelled',
          orderId: order.id,
          reason: 'payment_timeout',
        });
      } catch (error) {
        console.error(`取消订单 ${order.id} 失败:`, error);
      }
    }

    console.log('超时订单处理完成');
  } catch (error) {
    console.error('检查超时订单失败:', error);
  }
}

/**
 * 启动订单超时检查服务
 * 每分钟执行一次检查
 */
export function startOrderTimeoutChecker() {
  // 每分钟的第 0 秒执行
  cron.schedule('0 * * * * *', () => {
    console.log('开始检查超时订单...');
    checkAndCancelExpiredOrders();
  });

  console.log('订单超时检查服务已启动（每分钟检查一次）');
}

/**
 * 手动触发订单超时检查（用于测试）
 */
export async function manualCheckExpiredOrders() {
  await checkAndCancelExpiredOrders();
}
