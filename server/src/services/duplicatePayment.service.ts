// 防重复支付服务
// 使用内存缓存记录正在处理的支付请求，避免重复支付

class DuplicatePaymentGuard {
  private pendingPayments: Map<string, { timestamp: number; userId: string }>;
  private static instance: DuplicatePaymentGuard;
  private readonly EXPIRY_TIME = 5 * 60 * 1000; // 5 分钟过期

  private constructor() {
    this.pendingPayments = new Map();
    // 定期清理过期记录
    setInterval(() => this.cleanup(), 60 * 1000); // 每分钟清理一次
  }

  static getInstance(): DuplicatePaymentGuard {
    if (!DuplicatePaymentGuard.instance) {
      DuplicatePaymentGuard.instance = new DuplicatePaymentGuard();
    }
    return DuplicatePaymentGuard.instance;
  }

  /**
   * 检查并标记支付请求
   * @param orderId 订单 ID
   * @param userId 用户 ID
   * @returns 是否允许支付（true 表示可以支付，false 表示正在处理中）
   */
  tryLock(orderId: string, userId: string): boolean {
    const existing = this.pendingPayments.get(orderId);

    // 如果订单不存在或已过期，允许支付
    if (!existing || Date.now() > existing.timestamp + this.EXPIRY_TIME) {
      this.pendingPayments.set(orderId, {
        timestamp: Date.now(),
        userId,
      });
      return true;
    }

    // 订单正在处理中，拒绝支付
    return false;
  }

  /**
   * 释放支付锁
   * @param orderId 订单 ID
   */
  release(orderId: string): void {
    this.pendingPayments.delete(orderId);
  }

  /**
   * 检查订单是否正在处理
   * @param orderId 订单 ID
   */
  isProcessing(orderId: string): boolean {
    const existing = this.pendingPayments.get(orderId);
    if (!existing) return false;

    // 检查是否过期
    if (Date.now() > existing.timestamp + this.EXPIRY_TIME) {
      this.pendingPayments.delete(orderId);
      return false;
    }

    return true;
  }

  /**
   * 清理过期记录
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [orderId, payment] of this.pendingPayments.entries()) {
      if (now > payment.timestamp + this.EXPIRY_TIME) {
        this.pendingPayments.delete(orderId);
      }
    }
  }

  /**
   * 获取正在处理的支付数量
   */
  getProcessingCount(): number {
    return this.pendingPayments.size;
  }
}

// 导出单例
export const duplicatePaymentGuard = DuplicatePaymentGuard.getInstance();
