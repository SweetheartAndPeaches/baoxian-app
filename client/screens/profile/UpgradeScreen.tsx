import React from 'react';
import { View, ScrollView } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { createStyles } from './UpgradeStyles';

export default function UpgradeScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();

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
              >
                <ThemedText variant="body" color={theme.buttonPrimaryText}>
                  立即升级
                </ThemedText>
              </TouchableOpacity>
            </ThemedView>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

import { useMemo } from 'react';
import { TouchableOpacity } from 'react-native';
import { FontAwesome6 } from '@expo/vector-icons';
