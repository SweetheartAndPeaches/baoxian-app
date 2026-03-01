// 支付配置
// 注意：在生产环境中，这些配置应该从环境变量中读取
export const paymentConfig = {
  // 支付宝配置
  alipay: {
    appId: process.env.ALIPAY_APP_ID || 'your_alipay_app_id',
    privateKey: process.env.ALIPAY_PRIVATE_KEY || 'your_alipay_private_key',
    alipayPublicKey: process.env.ALIPAY_PUBLIC_KEY || 'your_alipay_public_key',
    gateway: process.env.ALIPAY_GATEWAY || 'https://openapi.alipaydev.com/gateway.do', // 开发环境使用沙箱环境
    notifyUrl: process.env.ALIPAY_NOTIFY_URL || 'https://your-domain.com/api/v1/payment/alipay/notify',
  },

  // 微信支付配置
  wechat: {
    appId: process.env.WECHAT_APP_ID || 'your_wechat_app_id',
    mchId: process.env.WECHAT_MCH_ID || 'your_wechat_mch_id',
    apiKey: process.env.WECHAT_API_KEY || 'your_wechat_api_key',
    certPath: process.env.WECHAT_CERT_PATH || '',
    keyPath: process.env.WECHAT_KEY_PATH || '',
    notifyUrl: process.env.WECHAT_NOTIFY_URL || 'https://your-domain.com/api/v1/payment/wechat/notify',
  },
};
