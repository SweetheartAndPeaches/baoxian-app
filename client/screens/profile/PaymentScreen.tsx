import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, Modal, Image, Alert, Platform } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useWebSocket } from '@/hooks/useWebSocket';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';
import { createStyles } from './PaymentStyles';
import { payWithAlipay, payWithWechat, payWithWeb } from '@/services/payment.service';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
  const params = useSafeSearchParams<{ orderId: string; amount: string; subscriptionType: string; userId: string }>();

  const [paymentMethod, setPaymentMethod] = useState<'alipay' | 'wechat'>('alipay');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(900); // 15分钟倒计时
  const [order, setOrder] = useState<Order | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null);
  const [paymentData, setPaymentData] = useState<any>(null);

  const amount = parseFloat(params.amount || '99');
  const subscriptionType = params.subscriptionType || 'personal';

  // WebSocket 连接
  const { lastMessage, clearLastMessage } = useWebSocket(params.userId || null);

  // 监听 WebSocket 消息
  useEffect(() => {
    if (lastMessage) {
      if (lastMessage.type === 'payment_success') {
        // 支付成功
        setShowSuccessModal(true);
        if (pollingInterval) {
          clearInterval(pollingInterval);
        }
      } else if (lastMessage.type === 'payment_failed' || lastMessage.type === 'order_cancelled') {
        // 支付失败或订单取消
        Alert.alert('提示', lastMessage.type === 'order_cancelled' ? '订单已超时取消' : '支付失败');
        router.back();
      }
      clearLastMessage();
    }
  }, [lastMessage, clearLastMessage, router, pollingInterval]);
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
    } else {
      // 如果没有订单 ID，则创建新订单
      createOrderAndFetchPaymentData();
    }

    // 倒计时
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          if (pollingInterval) clearInterval(pollingInterval);
          Alert.alert('提示', '支付超时，订单已取消');
          router.back();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
      if (pollingInterval) clearInterval(pollingInterval);
    };
  }, [params.orderId, paymentMethod]);

  const fetchOrderDetails = async (orderId: string) => {
    try {
      console.log('获取订单详情:', orderId);
      const response = await fetch(`${API_BASE_URL}/api/v1/orders/${orderId}`);
      const data = await response.json();
      console.log('订单详情响应:', data);

      if (data.order) {
        setOrder(data.order);
        // 获取支付数据
        if (data.payment) {
          setPaymentData(data.payment);
        }
      }
    } catch (error) {
      console.error('Failed to fetch order:', error);
    }
  };

  // 创建订单并获取支付数据
  const createOrderAndFetchPaymentData = async () => {
    try {
      const userId = params.userId || await AsyncStorage.getItem('userId');
      if (!userId) {
        Alert.alert('错误', '用户信息不存在，请重新登录');
        return;
      }

      console.log('创建订单:', {
        userId,
        subscriptionType,
        amount,
        paymentMethod,
      });

      const response = await fetch(`${API_BASE_URL}/api/v1/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          subscriptionType,
          amount,
          paymentMethod,
        }),
      });

      const data = await response.json();
      console.log('创建订单响应:', data);

      if (data.success) {
        if (data.payment) {
          setPaymentData(data.payment);
        }
        if (data.order) {
          setOrder(data.order);
        }
      } else {
        Alert.alert('错误', data.error || '创建订单失败');
      }
    } catch (error) {
      console.error('创建订单失败:', error);
      Alert.alert('错误', '创建订单失败，请重试');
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
      // 获取用户 ID
      const userId = params.userId || await AsyncStorage.getItem('userId');

      if (!userId) {
        Alert.alert('错误', '用户信息不存在，请重新登录');
        setLoading(false);
        return;
      }

      // 如果没有支付数据，先获取订单详情
      if (!paymentData) {
        console.log('支付数据不存在，正在获取订单详情...');
        if (params.orderId) {
          await fetchOrderDetails(params.orderId);
        } else {
          await createOrderAndFetchPaymentData();
        }

        // 等待一下，确保 paymentData 已更新
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // 再次检查支付数据
      if (!paymentData) {
        Alert.alert('错误', '获取支付信息失败，请重试');
        setLoading(false);
        return;
      }

      console.log('支付数据:', paymentData);

      // Web 端：打开支付链接
      if (Platform.OS === 'web') {
        const url = paymentMethod === 'alipay' ? paymentData.payUrl : paymentData.codeUrl;
        console.log('打开支付链接:', url);

        const result = await payWithWeb(url);
        if (result.success) {
          // 开始轮询支付状态
          startPollingPaymentStatus();
          Alert.alert('提示', '请在打开的页面完成支付');
        } else {
          Alert.alert('错误', result.error || '打开支付页面失败');
        }
      } else {
        // 移动端：调用原生支付 SDK
        if (paymentMethod === 'alipay') {
          const result = await payWithAlipay(paymentData?.orderStr || '');
          if (result.success) {
            // 支付成功，开始轮询确认
            startPollingPaymentStatus();
          } else {
            Alert.alert('支付失败', result.error || '请重试');
          }
        } else if (paymentMethod === 'wechat') {
          const result = await payWithWechat(paymentData?.orderData || {});
          if (result.success) {
            // 支付成功，开始轮询确认
            startPollingPaymentStatus();
          } else {
            Alert.alert('支付失败', result.error || '请重试');
          }
        }
      }
    } catch (error: any) {
      console.error('支付失败:', error);
      Alert.alert('支付失败', error.message || '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  // 开始轮询支付状态
  const startPollingPaymentStatus = () => {
    if (pollingInterval) clearInterval(pollingInterval);

    const interval = setInterval(async () => {
      if (!params.orderId) return;

      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/orders/${params.orderId}`);
        const data = await response.json();

        if (data.order) {
          setOrder(data.order);

          if (data.order.status === 'paid') {
            clearInterval(interval);
            setShowSuccessModal(true);
          } else if (data.order.status === 'cancelled' || data.order.status === 'failed') {
            clearInterval(interval);
            Alert.alert('提示', data.order.status === 'cancelled' ? '订单已取消' : '支付失败');
            router.back();
          }
        }
      } catch (error) {
        console.error('查询订单状态失败:', error);
      }
    }, 2000); // 每 2 秒查询一次

    setPollingInterval(interval);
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
