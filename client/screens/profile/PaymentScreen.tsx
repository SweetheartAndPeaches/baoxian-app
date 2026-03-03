import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Modal, Image, Alert, Platform, Linking, Animated, Easing } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';
import { createStyles } from './PaymentStyles';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Spacing } from '@/constants/theme';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

interface PaymentWay {
  code: string;
  name: string;
  icon: string;
  category: string;
}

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
  const params = useSafeSearchParams<{ orderId: string; amount: string; subscriptionType: string; userId: string; paymentData?: string }>();

  const [paymentMethod, setPaymentMethod] = useState<string>('ZFB_YS');
  const [paymentWays, setPaymentWays] = useState<Record<string, PaymentWay[]>>({});
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(900); // 15分钟倒计时
  const [order, setOrder] = useState<Order | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showWaitingModal, setShowWaitingModal] = useState(false);
  const [payUrl, setPayUrl] = useState<string | null>(null);
  
  // 使用 useRef 存储轮询定时器，避免触发重新渲染
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const amount = parseFloat(params.amount || '99');
  const subscriptionType = params.subscriptionType || 'personal';

  // 旋转动画
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spinAnimation = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinAnimation.start();

    return () => spinAnimation.stop();
  }, [spinValue]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getSubscriptionName = (type: string) => {
    switch (type) {
      case 'personal': return '个人版';
      case 'enterprise': return '企业版';
      default: return type;
    }
  };

  // 获取支付方式列表
  useEffect(() => {
    fetchPaymentMethods();
  }, []);

  const fetchPaymentMethods = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/payment/methods`);
      const data = await response.json();
      if (data.success) {
        setPaymentWays(data.data);
      }
    } catch (error) {
      console.error('获取支付方式失败:', error);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    // 倒计时
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
          setShowWaitingModal(false);
          setShowQrModal(false);
          Alert.alert('提示', '支付超时，订单已取消');
          router.back();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    };
  }, [router]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 开始轮询支付状态
  const startPollingPaymentStatus = useCallback((orderId: string) => {
    if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);

    const interval = setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/payment/order/${orderId}`);
        const data = await response.json();

        if (data.success && data.data) {
          setOrder(data.data);

          if (data.data.status === 'paid') {
            clearInterval(interval);
            setShowQrModal(false);
            setShowWaitingModal(false);
            setShowSuccessModal(true);
          } else if (data.data.status === 'cancelled' || data.data.status === 'failed') {
            clearInterval(interval);
            setShowQrModal(false);
            setShowWaitingModal(false);
            Alert.alert('提示', data.data.status === 'cancelled' ? '订单已取消' : '支付失败');
            router.back();
          }
        }
      } catch (error) {
        console.error('查询订单状态失败:', error);
      }
    }, 2000); // 每 2 秒查询一次

    pollingIntervalRef.current = interval;
  }, [API_BASE_URL, setOrder, setShowQrModal, setShowWaitingModal, setShowSuccessModal, router]);

  const handleCancel = useCallback(() => {
    if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    setShowWaitingModal(false);
    setShowQrModal(false);
    router.back();
  }, [router]);

  const handleSuccessConfirm = useCallback(() => {
    setShowSuccessModal(false);
    router.replace('/profile');
  }, [router]);

  const handlePay = useCallback(async () => {
    setLoading(true);
    try {
      // 检查是否已经从升级页面传递了支付数据
      const existingPaymentData = params.paymentData;

      if (existingPaymentData) {
        // 如果已经有支付数据，直接使用
        console.log('使用已有的支付数据:', existingPaymentData);
        const data = JSON.parse(existingPaymentData);

        setPaymentData(data);
        setOrder({ id: data.orderId, subscription_type: subscriptionType, amount, status: 'pending' });

        // 处理支付方式
        const paymentInfo = data.data || data;
        const payUrl = paymentInfo?.payData || paymentInfo?.payUrl;
        const codeUrl = paymentInfo?.codeUrl;

        if (Platform.OS === 'web') {
          // Web 端：根据返回的支付信息处理
          if (payUrl) {
            setQrCode(payUrl);
            setShowQrModal(true);
            startPollingPaymentStatus(data.orderId);
          } else if (codeUrl) {
            setQrCode(codeUrl);
            setShowQrModal(true);
            startPollingPaymentStatus(data.orderId);
          } else {
            startPollingPaymentStatus(data.orderId);
          }
        } else {
          // 移动端：显示二维码或提示
          if (codeUrl) {
            setQrCode(codeUrl);
            setShowQrModal(true);
            startPollingPaymentStatus(data.orderId);
          } else if (payUrl) {
            setPayUrl(payUrl);
            Alert.alert(
              '前往支付',
              '即将打开支付宝支付页面\n\n支付完成后请关闭支付页面\n系统会自动检测支付状态',
              [
                { text: '取消', style: 'cancel' },
                {
                  text: '前往支付',
                  onPress: () => {
                    Linking.openURL(payUrl);
                    setShowWaitingModal(true);
                    startPollingPaymentStatus(data.orderId);
                  },
                },
              ]
            );
          } else {
            startPollingPaymentStatus(data.orderId);
          }
        }
        setLoading(false);
        return;
      }

      // 如果没有支付数据，创建新订单
      const userId = params.userId || await AsyncStorage.getItem('userId');

      if (!userId) {
        Alert.alert('错误', '用户信息不存在，请重新登录');
        setLoading(false);
        return;
      }

      console.log('创建订单:', {
        userId,
        productType: subscriptionType,
        productName: getSubscriptionName(subscriptionType),
        amount,
        wayCode: paymentMethod,
      });

      // 调用支付创建接口
      const response = await fetch(`${API_BASE_URL}/api/v1/payment/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          productType: subscriptionType,
          productName: getSubscriptionName(subscriptionType),
          amount,
          wayCode: paymentMethod,
        }),
      });

      const data = await response.json();
      console.log('支付创建响应:', data);

      if (data.success) {
        setPaymentData(data.data);
        setOrder({ id: data.data.orderId, subscription_type: subscriptionType, amount, status: 'pending' });

        // 处理支付方式
        const paymentData = data.data.data;
        const payUrl = paymentData?.payData || paymentData?.payUrl;
        const codeUrl = paymentData?.codeUrl;

        if (Platform.OS === 'web') {
          // Web 端：根据返回的支付信息处理
          if (payUrl) {
            setQrCode(payUrl);
            setShowQrModal(true);
            startPollingPaymentStatus(data.data.orderId);
          } else if (codeUrl) {
            setQrCode(codeUrl);
            setShowQrModal(true);
            startPollingPaymentStatus(data.data.orderId);
          } else {
            startPollingPaymentStatus(data.data.orderId);
          }
        } else {
          // 移动端：显示二维码或提示
          if (codeUrl) {
            setQrCode(codeUrl);
            setShowQrModal(true);
            startPollingPaymentStatus(data.data.orderId);
          } else if (payUrl) {
            Alert.alert(
              '提示',
              '请在浏览器中打开支付页面完成支付',
              [
                { text: '取消', style: 'cancel' },
                {
                  text: '打开',
                  onPress: () => {
                    Linking.openURL(payUrl);
                    startPollingPaymentStatus(data.data.orderId);
                  },
                },
              ]
            );
          } else {
            startPollingPaymentStatus(data.data.orderId);
          }
        }
      } else {
        Alert.alert('错误', data.error || '创建支付订单失败');
      }
    } catch (error: any) {
      console.error('支付失败:', error);
      Alert.alert('支付失败', error.message || '请稍后重试');
    } finally {
      setLoading(false);
    }
  }, [
    params.paymentData,
    subscriptionType,
    amount,
    setPaymentData,
    setOrder,
    setShowQrModal,
    setShowWaitingModal,
    setPayUrl,
    setQrCode,
    setLoading,
    startPollingPaymentStatus,
    API_BASE_URL,
    Platform,
  ]);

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

          {Object.entries(paymentWays).map(([category, ways]) => (
            <View key={category}>
              <ThemedText variant="caption" color={theme.textSecondary} style={{ marginBottom: Spacing.sm }}>
                {category === 'alipay' ? '支付宝' : category === 'wechat' ? '微信支付' : category}
              </ThemedText>
              {ways.map((way) => (
                <TouchableOpacity
                  key={way.code}
                  style={[
                    styles.paymentOption,
                    paymentMethod === way.code && { borderColor: theme.primary, backgroundColor: theme.primary + '05' },
                  ]}
                  onPress={() => setPaymentMethod(way.code)}
                >
                  <View style={styles.paymentOptionLeft}>
                    <View style={[
                      styles.paymentIcon,
                      { backgroundColor: category === 'alipay' ? '#1677FF' : '#07C160' }
                    ]}>
                      <FontAwesome6
                        name={category === 'alipay' ? 'alipay' : 'weixin'}
                        size={24}
                        color="#FFFFFF"
                      />
                    </View>
                    <ThemedText variant="body" color={theme.textPrimary}>
                      {way.name}
                    </ThemedText>
                  </View>
                  <FontAwesome6
                    name="circle-check"
                    size={20}
                    color={paymentMethod === way.code ? theme.primary : theme.border}
                  />
                </TouchableOpacity>
              ))}
            </View>
          ))}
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

      {/* 支付弹窗 */}
      <Modal visible={showQrModal} transparent animationType="fade">
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modalOverlay}
          onPress={() => setShowQrModal(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText variant="h4" color={theme.textPrimary} style={styles.modalTitle}>
              支付方式
            </ThemedText>

            {qrCode && (
              <View style={styles.qrCodeContainer}>
                {qrCode.startsWith('http') ? (
                  // 显示支付链接
                  <View style={styles.payUrlContainer}>
                    <ThemedText variant="body" color={theme.textSecondary} style={styles.payUrlText}>
                      请点击下方按钮前往支付页面
                    </ThemedText>
                    <TouchableOpacity
                      style={[styles.modalButton, { backgroundColor: theme.primary }]}
                      onPress={() => {
                        if (Platform.OS === 'web') {
                          window.open(qrCode, '_blank');
                        } else {
                          Linking.openURL(qrCode);
                        }
                      }}
                    >
                      <ThemedText variant="body" color={theme.buttonPrimaryText}>
                        前往支付
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                ) : (
                  // 显示二维码
                  <Image source={{ uri: qrCode }} style={styles.qrCode} />
                )}
              </View>
            )}

            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.textMuted }]}
              onPress={() => setShowQrModal(false)}
            >
              <ThemedText variant="body" color={theme.buttonPrimaryText}>
                关闭
              </ThemedText>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 等待支付弹窗 */}
      <Modal visible={showWaitingModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            {/* 旋转的加载图标 */}
            <View style={styles.loadingContainer}>
              <Animated.View style={[
                styles.loadingSpinner,
                { borderColor: theme.primary, transform: [{ rotate: spin }] }
              ]} />
            </View>

            <ThemedText variant="h3" color={theme.textPrimary} style={styles.modalTitle}>
              等待支付...
            </ThemedText>

            <ThemedText variant="body" color={theme.textSecondary} style={styles.modalText}>
              请在支付页面完成支付
            </ThemedText>

            <ThemedText variant="body" color={theme.textSecondary} style={styles.modalText}>
              系统会自动检测支付状态，无需刷新页面
            </ThemedText>

            {/* 倒计时 */}
            <View style={[styles.countdownContainer, { backgroundColor: theme.backgroundTertiary }]}>
              <ThemedText variant="caption" color={theme.textMuted}>
                剩余时间
              </ThemedText>
              <ThemedText variant="h3" color={theme.primary}>
                {formatTime(countdown)}
              </ThemedText>
            </View>

            {/* 重新打开支付页面的按钮 */}
            {payUrl && (
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.backgroundTertiary }]}
                onPress={() => {
                  if (Platform.OS === 'web') {
                    window.open(payUrl, '_blank');
                  } else {
                    Linking.openURL(payUrl);
                  }
                }}
              >
                <ThemedText variant="body" color={theme.textPrimary}>
                  重新打开支付页面
                </ThemedText>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.textMuted }]}
              onPress={handleCancel}
            >
              <ThemedText variant="body" color={theme.buttonPrimaryText}>
                取消订单
              </ThemedText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
