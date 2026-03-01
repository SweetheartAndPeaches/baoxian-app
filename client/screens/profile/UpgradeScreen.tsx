import React, { useState, useMemo } from 'react';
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

  const handleUpgrade = async (planId: string, amount: number) => {
    if (loading) return;

    setLoading(planId);

    try {
      // 创建订单
      const orderResponse = await fetch(`${API_BASE_URL}/api/v1/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'demo-user-123',
          subscriptionType: planId,
          amount,
          paymentMethod: 'alipay', // 默认使用支付宝
        }),
      });

      const orderData = await orderResponse.json();

      if (!orderData.success) {
        throw new Error(orderData.error || '创建订单失败');
      }

      // 跳转到支付页面
      router.push('/profile/payment', {
        orderId: orderData.order.id,
        amount: amount.toString(),
        subscriptionType: planId,
        userId: 'demo-user-123',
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
      price: '¥99/月',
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
    },
    {
      id: 'enterprise',
      name: '企业版',
      price: '¥999/月',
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
            选择适合您的套餐，解锁更多功能
          </ThemedText>
        </ThemedView>

        <View style={styles.plans}>
          {plans.map((plan) => (
            <ThemedView
              key={plan.id}
              level="default"
              style={[styles.planCard, plan.popular && styles.popularCard]}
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
                style={[styles.upgradeButton, { backgroundColor: theme.primary }]}
                onPress={() => handleUpgrade(plan.id, plan.id === 'personal' ? 99 : 999)}
                disabled={loading === plan.id}
              >
                {loading === plan.id ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <ThemedText variant="body" color={theme.buttonPrimaryText}>
                    立即升级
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
