import React, { useState, useMemo, useEffect } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { FontAwesome6 } from '@expo/vector-icons';
import { createStyles } from './UpgradeStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

export default function UpgradeScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [subscriptionType, setSubscriptionType] = useState<'free' | 'personal' | 'enterprise'>('free');
  const [loadingUser, setLoadingUser] = useState(true);

  // 获取用户订阅状态
  useEffect(() => {
    fetchUserSubscription();
  }, []);

  const fetchUserSubscription = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/users/demo-user-123/limits`);
      const data = await response.json();
      if (data.subscriptionType) {
        setSubscriptionType(data.subscriptionType);
      }
    } catch (error) {
      console.error('获取用户订阅状态失败:', error);
    } finally {
      setLoadingUser(false);
    }
  };

  const handleUpgrade = async (planId: string, amount: number) => {
    if (loading) return;

    setLoading(planId);

    try {
      // 直接调用支付创建接口，不先创建空订单
      const planName = planId === 'personal' ? '个人版' : '企业版';

      console.log('创建订单:', {
        userId: 'demo-user-123',
        productType: planId,
        productName: planName,
        amount,
        wayCode: 'ZFB_YS',
      });

      const response = await fetch(`${API_BASE_URL}/api/v1/payment/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'demo-user-123',
          productType: planId,
          productName: planName,
          amount,
          wayCode: 'ZFB_YS',
        }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || '创建支付订单失败');
      }

      // 跳转到支付页面，传递 138Pay 返回的订单 ID
      router.push('/profile/payment', {
        orderId: data.data.orderId,
        amount: amount.toString(),
        subscriptionType: planId,
        userId: 'demo-user-123',
        paymentData: JSON.stringify(data.data),
      });
    } catch (error: any) {
      Alert.alert('错误', error.message || '创建订单失败');
    } finally {
      setLoading(null);
    }
  };

  const plans = [
    {
      id: 'personal',
      name: '个人版',
      price: '¥20/月',
      yearlyPrice: '¥999/年',
      features: [
        '短视频脚本：50次/月',
        '海报文案：100次/月',
        '小红书文案：100次/月',
        '全部场景库访问',
        '智能推荐功能',
        '无水印输出',
      ],
      popular: true,
      // 禁用逻辑：如果用户已经是个人版或企业版，禁用个人版升级
      disabled: subscriptionType === 'personal' || subscriptionType === 'enterprise',
      disabledReason: subscriptionType === 'personal' ? '您已是个人版用户' : subscriptionType === 'enterprise' ? '您已是企业版用户' : undefined,
    },
    {
      id: 'enterprise',
      name: '企业版',
      price: '¥100/月',
      yearlyPrice: '联系客服',
      features: [
        '无限次生成',
        '团队共享模板',
        '自定义品牌模板',
        '子账号管理',
        'API接口访问',
        '专属客服支持',
      ],
      popular: false,
      // 禁用逻辑：如果用户已经是企业版，禁用企业版升级
      disabled: subscriptionType === 'enterprise',
      disabledReason: subscriptionType === 'enterprise' ? '您已是企业版用户' : undefined,
    },
  ];

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            升级套餐
          </ThemedText>
          <ThemedText variant="body" color={theme.textSecondary}>
            {loadingUser ? '加载中...' : `当前：${subscriptionType === 'free' ? '免费版' : subscriptionType === 'personal' ? '个人版' : '企业版'}`}
          </ThemedText>
        </ThemedView>

        <View style={styles.plans}>
          {plans.map((plan) => (
            <ThemedView
              key={plan.id}
              level="default"
              style={[
                styles.planCard,
                plan.popular && styles.popularCard,
                plan.disabled && styles.disabledCard,
              ]}
            >
              {plan.popular && (
                <View style={[styles.popularBadge, { backgroundColor: theme.primary }]}>
                  <ThemedText variant="caption" color="#FFFFFF">
                    推荐
                  </ThemedText>
                </View>
              )}

              <ThemedText variant="h4" color={theme.textPrimary}>
                {plan.name}
              </ThemedText>

              <ThemedText variant="h3" color={theme.primary} style={styles.price}>
                {plan.price}
              </ThemedText>

              <ThemedText variant="caption" color={theme.textMuted} style={styles.yearlyPrice}>
                {plan.yearlyPrice}
              </ThemedText>

              <View style={styles.features}>
                {plan.features.map((feature, index) => (
                  <View key={index} style={styles.feature}>
                    <FontAwesome6 name="check" size={14} color={theme.primary} />
                    <ThemedText variant="caption" color={theme.textSecondary}>
                      {feature}
                    </ThemedText>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                style={[
                  styles.upgradeButton,
                  {
                    backgroundColor: plan.disabled ? theme.textMuted : theme.primary,
                  },
                ]}
                onPress={() => handleUpgrade(plan.id, plan.id === 'personal' ? 20 : 100)}
                disabled={loading === plan.id || plan.disabled}
              >
                {loading === plan.id ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <ThemedText variant="body" color={theme.buttonPrimaryText}>
                    {plan.disabled ? (plan.disabledReason || '已订阅') : '立即升级'}
                  </ThemedText>
                )}
              </TouchableOpacity>
            </ThemedView>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
