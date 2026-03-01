import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { createStyles } from './styles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

export default function ProfileScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const [user, setUser] = useState({
    nickname: '保险代理人',
    subscriptionType: 'free',
  });
  const [limits, setLimits] = useState({
    video: { used: 0, limit: 0, remaining: 0 },
    poster: { used: 0, limit: 0, remaining: 0 },
    xiaohongshu: { used: 0, limit: 0, remaining: 0 },
    wechat: { used: 0, limit: 0, remaining: 0 },
  });
  const [loading, setLoading] = useState(true);

  // 获取用户生成次数
  useEffect(() => {
    fetchUserLimits();
  }, []);

  const fetchUserLimits = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/users/demo-user-123/limits`);
      const data = await response.json();
      setLimits({
        video: { used: data.video?.used || 0, limit: data.video?.limit || 0, remaining: data.video?.remaining || 0 },
        poster: { used: data.poster?.used || 0, limit: data.poster?.limit || 0, remaining: data.poster?.remaining || 0 },
        xiaohongshu: { used: data.xiaohongshu?.used || 0, limit: data.xiaohongshu?.limit || 0, remaining: data.xiaohongshu?.remaining || 0 },
        wechat: { used: data.wechat?.used || 0, limit: data.wechat?.limit || 0, remaining: data.wechat?.remaining || 0 },
      });
      if (data.subscriptionType) {
        setUser(prev => ({ ...prev, subscriptionType: data.subscriptionType }));
      }
    } catch (error) {
      console.error('Failed to fetch user limits:', error);
    } finally {
      setLoading(false);
    }
  };

  const menuItems = [
    {
      id: 'history',
      title: '生成历史',
      icon: 'clock-rotate-left',
      route: '/profile/history',
    },
    {
      id: 'favorites',
      title: '我的收藏',
      icon: 'heart',
      route: '/profile/favorites',
    },
    {
      id: 'upgrade',
      title: '升级套餐',
      icon: 'crown',
      route: '/profile/upgrade',
      badge: user.subscriptionType === 'free' ? '推荐' : undefined,
    },
    {
      id: 'orders',
      title: '订单记录',
      icon: 'receipt',
      route: '/profile/orders',
    },
    {
      id: 'settings',
      title: '设置',
      icon: 'gear',
      route: '/profile/settings',
    },
    {
      id: 'help',
      title: '帮助与反馈',
      icon: 'circle-question',
      route: '/profile/help',
    },
  ];

  const getSubscriptionText = () => {
    switch (user.subscriptionType) {
      case 'free':
        return '免费版';
      case 'personal':
        return '个人版';
      case 'enterprise':
        return '企业版';
      default:
        return '免费版';
    }
  };

  const getSubscriptionColor = () => {
    switch (user.subscriptionType) {
      case 'free':
        return '#9CA3AF';
      case 'personal':
        return '#4F46E5';
      case 'enterprise':
        return '#F59E0B';
      default:
        return '#9CA3AF';
    }
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Profile Header */}
        <ThemedView level="root" style={styles.header}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <FontAwesome6 name="user" size={32} color={theme.textSecondary} />
            </View>
          </View>
          <ThemedText variant="h3" color={theme.textPrimary}>
            {user.nickname}
          </ThemedText>
          <View style={styles.subscriptionBadge}>
            <FontAwesome6 name="crown" size={14} color={getSubscriptionColor()} />
            <ThemedText
              variant="caption"
              color={getSubscriptionColor()}
              style={{ marginLeft: 4 }}
            >
              {getSubscriptionText()}
            </ThemedText>
          </View>
        </ThemedView>

        {/* Usage Limits */}
        {user.subscriptionType !== 'enterprise' && (
          <ThemedView level="root" style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText variant="h4" color={theme.textPrimary} style={styles.sectionTitle}>
                本月使用次数
              </ThemedText>
              <TouchableOpacity onPress={fetchUserLimits}>
                <FontAwesome6 name="rotate-right" size={16} color={theme.primary} />
              </TouchableOpacity>
            </View>

            {loading ? (
              <ThemedView level="default" style={styles.loadingContainer}>
                <ThemedText variant="body" color={theme.textMuted}>
                  加载中...
                </ThemedText>
              </ThemedView>
            ) : (
              <View style={styles.limits}>
                <View style={styles.limitItem}>
                  <View style={styles.limitIcon}>
                    <FontAwesome6 name="video" size={20} color={theme.primary} />
                  </View>
                  <View style={styles.limitInfo}>
                    <ThemedText variant="caption" color={theme.textMuted}>
                      短视频脚本
                    </ThemedText>
                    <ThemedText variant="body" color={theme.textPrimary}>
                      {limits.video.used}/{limits.video.limit === 999999 ? '无限制' : limits.video.limit}
                    </ThemedText>
                  </View>
                  <View style={styles.limitBar}>
                    <View
                      style={[
                        styles.limitProgress,
                        {
                          width: limits.video.limit === 999999
                            ? '100%'
                            : `${(limits.video.used / limits.video.limit) * 100}%`,
                          backgroundColor: theme.primary,
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.limitItem}>
                  <View style={styles.limitIcon}>
                    <FontAwesome6 name="image" size={20} color={theme.primary} />
                  </View>
                  <View style={styles.limitInfo}>
                    <ThemedText variant="caption" color={theme.textMuted}>
                      海报文案
                    </ThemedText>
                    <ThemedText variant="body" color={theme.textPrimary}>
                      {limits.poster.used}/{limits.poster.limit === 999999 ? '无限制' : limits.poster.limit}
                    </ThemedText>
                  </View>
                  <View style={styles.limitBar}>
                    <View
                      style={[
                        styles.limitProgress,
                        {
                          width: limits.poster.limit === 999999
                            ? '100%'
                            : `${(limits.poster.used / limits.poster.limit) * 100}%`,
                          backgroundColor: theme.primary,
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.limitItem}>
                  <View style={styles.limitIcon}>
                    <FontAwesome6 name="hashtag" size={20} color={theme.primary} />
                  </View>
                  <View style={styles.limitInfo}>
                    <ThemedText variant="caption" color={theme.textMuted}>
                      小红书文案
                    </ThemedText>
                    <ThemedText variant="body" color={theme.textPrimary}>
                      {limits.xiaohongshu.used}/{limits.xiaohongshu.limit === 999999 ? '无限制' : limits.xiaohongshu.limit}
                    </ThemedText>
                  </View>
                  <View style={styles.limitBar}>
                    <View
                      style={[
                        styles.limitProgress,
                        {
                          width: limits.xiaohongshu.limit === 999999
                            ? '100%'
                            : `${(limits.xiaohongshu.used / limits.xiaohongshu.limit) * 100}%`,
                          backgroundColor: theme.primary,
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>
            )}
          </ThemedView>
        )}

        {/* Menu */}
        <ThemedView level="root" style={styles.section}>
          <ThemedText variant="h4" color={theme.textPrimary} style={styles.sectionTitle}>
            功能菜单
          </ThemedText>
          <View style={styles.menuList}>
            {menuItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.menuItem}
                onPress={() => router.push(item.route)}
              >
                <View style={styles.menuLeft}>
                  <View style={[styles.menuIcon, { backgroundColor: theme.primary + '15' }]}>
                    <FontAwesome6 name={item.icon as any} size={20} color={theme.primary} />
                  </View>
                  <ThemedText variant="body" color={theme.textPrimary}>
                    {item.title}
                  </ThemedText>
                </View>
                <View style={styles.menuRight}>
                  {item.badge && (
                    <View style={styles.badge}>
                      <ThemedText variant="caption" color="#FFFFFF">
                        {item.badge}
                      </ThemedText>
                    </View>
                  )}
                  <FontAwesome6 name="chevron-right" size={16} color={theme.textMuted} />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ThemedView>

        {/* Version */}
        <ThemedView level="root" style={styles.footer}>
          <ThemedText variant="caption" color={theme.textMuted}>
            版本 1.0.0
          </ThemedText>
        </ThemedView>
      </ScrollView>
    </Screen>
  );
}
