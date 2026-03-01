import { Platform, Alert } from 'react-native';

// 支付服务（简化版本）
// 注意：当前实现为简化版本，实际部署时需要根据平台集成真实的支付 SDK

/**
 * 支付宝支付
 */
export async function payWithAlipay(orderStr: string): Promise<{ success: boolean; result?: any; error?: string }> {
  // 简化版本：直接返回成功，实际应调用支付宝 SDK
  console.log('支付宝支付（模拟）:', orderStr);

  if (Platform.OS === 'web') {
    // Web 端：打开支付链接
    if (typeof window !== 'undefined' && window.open) {
      window.open(orderStr, '_blank');
    }
    return { success: true };
  }

  // 移动端：提示用户使用浏览器打开支付链接
  Alert.alert('支付提示', '请使用浏览器打开支付链接完成支付');

  return { success: true };
}

/**
 * 微信支付
 */
export async function payWithWechat(orderData: any): Promise<{ success: boolean; result?: any; error?: string }> {
  // 简化版本：直接返回成功，实际应调用微信支付 SDK
  console.log('微信支付（模拟）:', orderData);

  if (Platform.OS === 'web') {
    // Web 端：显示支付二维码
    Alert.alert('支付提示', '请扫描二维码完成支付');
    return { success: true };
  }

  // 移动端：提示用户
  Alert.alert('支付提示', '请使用微信扫描二维码完成支付');

  return { success: true };
}

/**
 * Web 端支付（打开支付链接）
 */
export async function payWithWeb(paymentUrl: string): Promise<{ success: boolean; error?: string }> {
  if (Platform.OS !== 'web') {
    return { success: false, error: '仅支持 Web 端' };
  }

  try {
    if (typeof window !== 'undefined' && window.open) {
      window.open(paymentUrl, '_blank');
    }
    return { success: true };
  } catch (error: any) {
    console.error('Web 支付失败:', error);
    return { success: false, error: error.message || '打开支付页面失败' };
  }
}
