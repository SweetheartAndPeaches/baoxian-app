import { paymentConfig } from '../config/payment.config';

// 简化版的支付宝服务（实际部署时需要完整的 SDK 集成）
// 注意：当前实现为简化版本，仅提供接口框架

export interface AlipayOrderParams {
  orderId: string;
  amount: number;
  subject: string;
  body?: string;
  userId: string;
}

/**
 * 创建支付宝支付订单
 */
export async function createAlipayOrder(params: AlipayOrderParams): Promise<{ payUrl: string; orderStr: string }> {
  // 实际部署时，这里应该调用真实的支付宝 SDK
  // 目前返回模拟的支付链接

  const payUrl = `${paymentConfig.alipay.gateway}?method=alipay.trade.page.pay&app_id=${paymentConfig.alipay.appId}&out_trade_no=${params.orderId}&total_amount=${params.amount.toFixed(2)}&subject=${encodeURIComponent(params.subject)}`;

  console.log('创建支付宝订单:', params);
  console.log('支付链接:', payUrl);

  return {
    payUrl,
    orderStr: payUrl,
  };
}

/**
 * 验证支付宝回调签名
 */
export function verifyAlipayNotify(params: any): boolean {
  // 实际部署时，这里应该使用支付宝 SDK 验证签名
  console.log('验证支付宝回调签名:', params);
  return true;
}

/**
 * 查询支付宝订单状态
 */
export async function queryAlipayOrder(orderId: string): Promise<any> {
  // 实际部署时，这里应该调用支付宝 SDK 查询订单状态
  console.log('查询支付宝订单状态:', orderId);
  return {
    code: '10000',
    tradeStatus: 'TRADE_SUCCESS',
  };
}

