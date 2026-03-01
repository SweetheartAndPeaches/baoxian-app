// 限流服务
// 使用滑动窗口算法实现限流

interface RateLimitConfig {
  windowMs: number; // 时间窗口（毫秒）
  maxRequests: number; // 最大请求数
}

interface RateLimitInfo {
  count: number;
  resetTime: number;
  windowStart: number;
}

class RateLimiter {
  private limits: Map<string, RateLimitInfo>;
  private static instance: RateLimiter;

  private constructor() {
    this.limits = new Map();
    // 定期清理过期限流记录
    setInterval(() => this.cleanup(), 60 * 1000); // 每分钟清理一次
  }

  static getInstance(): RateLimiter {
    if (!RateLimiter.instance) {
      RateLimiter.instance = new RateLimiter();
    }
    return RateLimiter.instance;
  }

  /**
   * 检查是否允许请求
   * @param key 限流键（通常是 userId 或 IP）
   * @param config 限流配置
   * @returns { allowed: boolean, remaining: number, resetTime: number }
   */
  check(key: string, config: RateLimitConfig): {
    allowed: boolean;
    remaining: number;
    resetTime: number;
  } {
    const now = Date.now();
    const limit = this.limits.get(key);

    if (!limit) {
      // 首次请求
      this.limits.set(key, {
        count: 1,
        resetTime: now + config.windowMs,
        windowStart: now,
      });
      return {
        allowed: true,
        remaining: config.maxRequests - 1,
        resetTime: now + config.windowMs,
      };
    }

    // 检查窗口是否过期
    if (now > limit.resetTime) {
      // 窗口过期，重新开始
      this.limits.set(key, {
        count: 1,
        resetTime: now + config.windowMs,
        windowStart: now,
      });
      return {
        allowed: true,
        remaining: config.maxRequests - 1,
        resetTime: now + config.windowMs,
      };
    }

    // 检查是否超过限制
    if (limit.count >= config.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: limit.resetTime,
      };
    }

    // 增加计数
    limit.count++;
    this.limits.set(key, limit);

    return {
      allowed: true,
      remaining: config.maxRequests - limit.count,
      resetTime: limit.resetTime,
    };
  }

  /**
   * 重置限流
   * @param key 限流键
   */
  reset(key: string): void {
    this.limits.delete(key);
  }

  /**
   * 清理过期记录
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [key, limit] of this.limits.entries()) {
      if (now > limit.resetTime) {
        this.limits.delete(key);
      }
    }
  }

  /**
   * 获取当前限流状态
   * @param key 限流键
   */
  getStatus(key: string): RateLimitInfo | null {
    return this.limits.get(key) || null;
  }
}

// 导出单例和预定义的限流配置
export const rateLimiter = RateLimiter.getInstance();

// 预定义的限流配置
export const RATE_LIMIT_CONFIGS = {
  // 订单创建限流：每分钟最多 5 个订单
  ORDER_CREATE: {
    windowMs: 60 * 1000,
    maxRequests: 5,
  },
  // 订单查询限流：每分钟最多 60 次查询
  ORDER_QUERY: {
    windowMs: 60 * 1000,
    maxRequests: 60,
  },
  // 支付回调限流：每分钟最多 10 次回调
  PAYMENT_CALLBACK: {
    windowMs: 60 * 1000,
    maxRequests: 10,
  },
  // API 通用限流：每分钟最多 100 次请求
  GENERAL_API: {
    windowMs: 60 * 1000,
    maxRequests: 100,
  },
};
