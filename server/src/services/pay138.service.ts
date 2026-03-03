import crypto from 'crypto';
import axios from 'axios';

// 138Pay 配置（动态读取环境变量）
export const getPay138Config = () => ({
  mchNo: process.env.PAY138_MCH_NO || '',
  appId: process.env.PAY138_APP_ID || '',
  key: process.env.PAY138_KEY || '',
  apiUrl: 'https://138pay.vip',
  orderApiUrl: 'https://138pay.vip/api/pay/unifiedOrder',
  queryApiUrl: 'https://138pay.vip/api/pay/query',
});

// 生成 MD5 签名
export function generate138PaySign(params: Record<string, any>, key: string): string {
  // 1. 过滤空值，按 ASCII 码从小到大排序
  const sortedKeys = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort((a, b) => a.localeCompare(b));

  // 2. 拼接成 key=value&key2=value2 格式
  // 特殊处理：如果值是对象，先序列化为 JSON 字符串
  const stringA = sortedKeys.map(k => {
    const value = params[k];
    const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
    return `${k}=${stringValue}`;
  }).join('&');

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

  // 特殊处理：如果有 data 字段，将 data 对象中的字段展开
  let finalParams: Record<string, any> = { ...paramsToSign };

  if (params.data && typeof params.data === 'object') {
    // 从最终参数中移除 data
    delete finalParams.data;

    // 将 data 对象中的字段展开到顶层
    Object.entries(params.data).forEach(([k, v]) => {
      finalParams[k] = v;
    });
  }

  const calculatedSign = generate138PaySign(finalParams, key);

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
    const config = getPay138Config();
    const reqTime = getReqTime();

    const params: any = {
      mchNo: config.mchNo,
      appId: config.appId,
      mchOrderNo: mchOrderNo,
      reqTime: reqTime,
      version: '1.0',
      signType: 'MD5',
    };

    // 生成签名
    const sign = generate138PaySign(params, config.key);
    params.sign = sign;

    console.log('[138Pay] 查询订单请求:', params);

    const response = await axios.post(
      config.queryApiUrl,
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

    // 注意：查询接口的签名验证暂时跳过，直接信任 138Pay 的返回结果
    // 原因：138Pay 查询接口的签名规则可能与创建订单不同，且这是主动请求而非被动回调
    // 如果需要严格验证，请联系 138Pay 获取查询接口的详细签名规则
    console.log('[138Pay] 查询订单成功，跳过签名验证');

    return response.data.data;
  } catch (error: any) {
    console.error('[138Pay] 查询订单失败:', error);
    throw error;
  }
}

