import crypto from 'crypto';

// 138Pay 支付工具函数

/**
 * 生成 MD5 签名
 * @param params 待签名参数对象
 * @param key 商户密钥
 * @returns 签名值（大写）
 */
export function generate138PaySign(params: Record<string, any>, key: string): string {
  // 1. 过滤空值，按 ASCII 码从小到大排序
  const sortedKeys = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort((a, b) => a.localeCompare(b));

  // 2. 拼接成 key=value&key2=value2 格式
  const stringA = sortedKeys.map(k => `${k}=${params[k]}`).join('&');

  // 3. 末尾拼接 &key=密钥
  const stringSignTemp = `${stringA}&key=${key}`;

  console.log('[138Pay] 待签名字符串:', stringSignTemp);

  // 4. MD5 运算，转为大写
  const sign = crypto
    .createHash('md5')
    .update(stringSignTemp, 'utf8')
    .digest('hex')
    .toUpperCase();

  console.log('[138Pay] 签名结果:', sign);

  return sign;
}

/**
 * 验证 138Pay 回调签名
 * @param params 回调参数
 * @param key 商户密钥
 * @returns 验证结果
 */
export function verify138PaySign(params: Record<string, any>, key: string): boolean {
  const sign = params.sign;

  if (!sign) {
    console.error('[138Pay] 缺少签名参数');
    return false;
  }

  // 移除 sign 参数，不参与签名验证
  const { sign: _, ...paramsToSign } = params;

  const calculatedSign = generate138PaySign(paramsToSign, key);

  return calculatedSign === sign;
}

/**
 * 生成商户订单号
 * @param userId 用户ID
 * @returns 订单号
 */
export function generateMchOrderNo(userId: string): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `BZ${userId.substring(0, 6)}${timestamp}${random}`;
}

/**
 * 获取当前时间戳（13位，精确到毫秒）
 * @returns 时间戳字符串
 */
export function getReqTime(): string {
  return Date.now().toString();
}
