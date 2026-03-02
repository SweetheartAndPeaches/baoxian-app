import crypto from 'crypto';
import axios from 'axios';

// 138Pay 配置
const PAY138_CONFIG = {
  mchNo: process.env.PAY138_MCH_NO || '',
  appId: process.env.PAY138_APP_ID || '',
  key: process.env.PAY138_KEY || '',
  apiUrl: 'https://138pay.vip',
};

// 生成 MD5 签名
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

// 验证 138Pay 回调签名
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

// 生成商户订单号
export function generateMchOrderNo(userId: string): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `BZ${userId.substring(0, 6)}${timestamp}${random}`;
}

// 获取当前时间戳（13位，精确到毫秒）
export function getReqTime(): string {
  return Date.now().toString();
}

/**
 * 查询 138Pay 订单状态
 * @param mchOrderNo 商户订单号
 * @returns 订单信息
 */
export async function query138PayOrder(mchOrderNo: string) {
  try {
    const reqTime = getReqTime();

    const params: any = {
      mchNo: PAY138_CONFIG.mchNo,
      appId: PAY138_CONFIG.appId,
      mchOrderNo: mchOrderNo,
      reqTime: reqTime,
      version: '1.0',
      signType: 'MD5',
    };

    // 生成签名
    const sign = generate138PaySign(params, PAY138_CONFIG.key);
    params.sign = sign;

    console.log('[138Pay] 查询订单请求:', params);

    const response = await axios.post(
      `${PAY138_CONFIG.apiUrl}/api/pay/query`,
      params,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('[138Pay] 查询订单响应:', response.data);

    // 检查返回码
    if (response.data.code !== 0) {
      console.error('[138Pay] 查询订单失败:', response.data.code, response.data.msg);
      throw new Error(response.data.msg || '查询订单失败');
    }

    // 验证返回签名
    if (response.data.sign) {
      const isValid = verify138PaySign(response.data, PAY138_CONFIG.key);
      if (!isValid) {
        console.error('[138Pay] 查询订单返回签名验证失败');
        throw new Error('返回签名验证失败');
      }
    }

    return response.data.data;
  } catch (error: any) {
    console.error('[138Pay] 查询订单失败:', error);
    throw error;
  }
}

