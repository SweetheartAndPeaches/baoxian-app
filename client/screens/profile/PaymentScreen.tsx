import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, Modal, Image, Alert } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';
import { createStyles } from './PaymentStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

interface Order {
  id: string;
  subscription_type: string;
  amount: number;
  status: string;
}

export default function PaymentScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const params = useSafeSearchParams<{ orderId: string; amount: string; subscriptionType: string }>();
  
  const [paymentMethod, setPaymentMethod] = useState<'alipay' | 'wechat'>('alipay');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(900); // 15分钟倒计时
  const [order, setOrder] = useState<Order | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const amount = parseFloat(params.amount || '99');
  const subscriptionType = params.subscriptionType || 'personal';
  const getSubscriptionName = (type: string) => {
    switch (type) {
      case 'personal': return '个人版';
      case 'enterprise': return '企业版';
      default: return type;
    }
  };

  useEffect(() => {
    // 获取订单详情
    if (params.orderId) {
      fetchOrderDetails(params.orderId);
    }

    // 倒计时
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          Alert.alert('提示', '支付超时，订单已取消');
          router.back();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [params.orderId]);

  const fetchOrderDetails = async (orderId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/orders/${orderId}`);
      const data = await response.json();
      if (data.order) {
        setOrder(data.order);
      }
    } catch (error) {
      console.error('Failed to fetch order:', error);
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePay = async () => {
    setLoading(true);
    try {
      // 模拟支付过程
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 更新订单状态为已支付
      if (params.orderId) {
        const response = await fetch(`${API_BASE_URL}/api/v1/orders/${params.orderId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: 'paid',
            transactionId: `${paymentMethod === 'alipay' ? 'ALI' : 'WX'}${Date.now()}`,
          }),
        });

        const data = await response.json();
        if (data.success) {
          setShowSuccessModal(true);
        } else {
          throw new Error(data.error || '支付失败');
        }
      }
    } catch (error: any) {
      Alert.alert('支付失败', error.message || '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  const handleSuccessConfirm = () => {
    router.replace('/profile');
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <ThemedView level="root" style={styles.header}>
          <TouchableOpacity onPress={handleCancel} style={styles.backButton}>
            <FontAwesome6 name="arrow-left" size={20} color={theme.textPrimary} />
          </TouchableOpacity>
          <ThemedText variant="h4" color={theme.textPrimary}>
            订单支付
          </ThemedText>
        </ThemedView>

        {/* 订单信息 */}
        <ThemedView level="default" style={styles.orderInfo}>
          <View style={styles.orderAmount}>
            <ThemedText variant="body" color={theme.textSecondary}>
              支付金额
            </ThemedText>
            <ThemedText variant="h2" color={theme.primary} style={styles.amount}>
              ¥{amount.toFixed(2)}
            </ThemedText>
          </View>

          <View style={styles.orderDetails}>
            <View style={styles.detailRow}>
              <ThemedText variant="body" color={theme.textSecondary}>
                商品名称
              </ThemedText>
              <ThemedText variant="body" color={theme.textPrimary}>
                {getSubscriptionName(subscriptionType)}
              </ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText variant="body" color={theme.textSecondary}>
                订单编号
              </ThemedText>
              <ThemedText variant="caption" color={theme.textMuted}>
                {params.orderId || order?.id || '-'}
              </ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText variant="body" color={theme.textSecondary}>
                支付剩余时间
              </ThemedText>
              <ThemedText variant="body" color={theme.error}>
                {formatTime(countdown)}
              </ThemedText>
            </View>
          </View>
        </ThemedView>

        {/* 支付方式选择 */}
        <ThemedView level="root" style={styles.paymentMethods}>
          <ThemedText variant="h4" color={theme.textPrimary} style={styles.sectionTitle}>
            选择支付方式
          </ThemedText>

          <TouchableOpacity
            style={[
              styles.paymentOption,
              paymentMethod === 'alipay' && { borderColor: theme.primary, backgroundColor: theme.primary + '05' },
            ]}
            onPress={() => setPaymentMethod('alipay')}
          >
            <View style={styles.paymentOptionLeft}>
              <View style={[styles.paymentIcon, { backgroundColor: '#1677FF' }]}>
                <FontAwesome6 name="alipay" size={24} color="#FFFFFF" />
              </View>
              <ThemedText variant="body" color={theme.textPrimary}>
                支付宝
              </ThemedText>
            </View>
            <FontAwesome6
              name="circle-check"
              size={20}
              color={paymentMethod === 'alipay' ? theme.primary : theme.border}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.paymentOption,
              paymentMethod === 'wechat' && { borderColor: theme.primary, backgroundColor: theme.primary + '05' },
            ]}
            onPress={() => setPaymentMethod('wechat')}
          >
            <View style={styles.paymentOptionLeft}>
              <View style={[styles.paymentIcon, { backgroundColor: '#07C160' }]}>
                <FontAwesome6 name="weixin" size={24} color="#FFFFFF" />
              </View>
              <ThemedText variant="body" color={theme.textPrimary}>
                微信支付
              </ThemedText>
            </View>
            <FontAwesome6
              name="circle-check"
              size={20}
              color={paymentMethod === 'wechat' ? theme.primary : theme.border}
            />
          </TouchableOpacity>
        </ThemedView>

        {/* 底部按钮 */}
        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={[styles.payButton, { backgroundColor: theme.primary }]}
            onPress={handlePay}
            disabled={loading}
          >
            <ThemedText variant="body" color={theme.buttonPrimaryText}>
              {loading ? '支付中...' : `确认支付 ¥${amount.toFixed(2)}`}
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
            <ThemedText variant="caption" color={theme.textMuted}>
              取消订单
            </ThemedText>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* 支付成功弹窗 */}
      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <View style={[styles.successIcon, { backgroundColor: theme.success + '15' }]}>
              <FontAwesome6 name="check" size={40} color={theme.success} />
            </View>
            <ThemedText variant="h3" color={theme.textPrimary} style={styles.modalTitle}>
              支付成功
            </ThemedText>
            <ThemedText variant="body" color={theme.textSecondary} style={styles.modalText}>
              恭喜您升级成功！
            </ThemedText>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.primary }]}
              onPress={handleSuccessConfirm}
            >
              <ThemedText variant="body" color={theme.buttonPrimaryText}>
                完成
              </ThemedText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
