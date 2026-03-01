import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { createStyles } from './styles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

interface RecentTask {
  id: string;
  name: string;
  icon: string;
  title: string;
  createdAt: string;
}

export default function HomeScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const [userId] = useState('demo-user-123');
  const [userSubscription, setUserSubscription] = useState('free');
  const [recentTasks, setRecentTasks] = useState<RecentTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // 获取用户订阅类型和最近生成记录
  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      // 获取用户订阅类型
      const limitsResponse = await fetch(`${API_BASE_URL}/api/v1/users/${userId}/limits`);
      const limitsData = await limitsResponse.json();
      if (limitsData.subscriptionType) {
        setUserSubscription(limitsData.subscriptionType);
      }

      // 获取最近生成记录
      const historyResponse = await fetch(`${API_BASE_URL}/api/v1/content/${userId}/history?limit=5`);
      const historyData = await historyResponse.json();
      setRecentTasks(historyData.records || []);
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchUserData();
    setRefreshing(false);
  };

  const quickActions = [
    {
      id: 'video-script',
      title: '短视频脚本',
      description: 'AI生成30-60秒专业脚本',
      icon: 'video',
      color: '#4F46E5',
      route: '/create/video-script',
    },
    {
      id: 'poster-copy',
      title: '海报文案',
      description: '一键生成海报标题和文案',
      icon: 'image',
      color: '#F59E0B',
      route: '/create/poster-copy',
    },
    {
      id: 'xiaohongshu',
      title: '小红书文案',
      description: '生成种草、科普等内容',
      icon: 'hashtag',
      color: '#EC4899',
      route: '/create/xiaohongshu',
    },
    {
      id: 'scenarios',
      title: '场景话术',
      description: '30+营销场景话术库',
      icon: 'comments',
      color: '#10B981',
      route: '/scenarios',
    },
  ];

  // 格式化时间
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return `${days}天前`;

    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <ThemedView level="root" style={styles.header}>
          <View style={styles.headerTop}>
            <ThemedView>
              <ThemedText variant="caption" color={theme.textMuted}>
                欢迎回来 👋
              </ThemedText>
              <ThemedText variant="h3" color={theme.textPrimary}>
                保险展业助手
              </ThemedText>
            </ThemedView>
            <TouchableOpacity style={styles.profileButton}>
              <FontAwesome6 name="circle-user" size={40} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Subscription Badge */}
          <View style={styles.subscriptionBadge}>
            <FontAwesome6 name="crown" size={16} color={userSubscription === 'free' ? '#9CA3AF' : '#F59E0B'} />
            <ThemedText
              variant="caption"
              color={userSubscription === 'free' ? theme.textMuted : theme.primary}
              style={{ marginLeft: 8 }}
            >
              {userSubscription === 'free' ? '免费版' : userSubscription === 'personal' ? '个人版' : '企业版'}
            </ThemedText>
          </View>
        </ThemedView>

        {/* Quick Actions */}
        <ThemedView level="root" style={styles.section}>
          <ThemedText variant="h4" color={theme.textPrimary} style={styles.sectionTitle}>
            快捷功能
          </ThemedText>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action) => (
              <TouchableOpacity
                key={action.id}
                style={styles.actionCard}
                onPress={() => router.push(action.route)}
              >
                <View style={[styles.actionIcon, { backgroundColor: action.color + '15' }]}>
                  <FontAwesome6 name={action.icon as any} size={24} color={action.color} />
                </View>
                <ThemedText variant="small" color={theme.textPrimary} style={styles.actionTitle}>
                  {action.title}
                </ThemedText>
                <ThemedText variant="caption" color={theme.textMuted} style={styles.actionDesc}>
                  {action.description}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>
        </ThemedView>

        {/* Recent Tasks */}
        <ThemedView level="root" style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText variant="h4" color={theme.textPrimary} style={styles.sectionTitle}>
              最近生成
            </ThemedText>
            <TouchableOpacity onPress={() => router.push('/profile/history')}>
              <ThemedText variant="caption" color={theme.primary}>
                查看全部
              </ThemedText>
            </TouchableOpacity>
          </View>
          <View style={styles.taskList}>
            {loading ? (
              <ThemedView level="default" style={styles.loadingContainer}>
                <ThemedText variant="body" color={theme.textMuted}>
                  加载中...
                </ThemedText>
              </ThemedView>
            ) : recentTasks.length === 0 ? (
              <ThemedView level="default" style={styles.emptyContainer}>
                <FontAwesome6 name="clock-rotate-left" size={32} color={theme.textMuted} />
                <ThemedText variant="caption" color={theme.textSecondary} style={styles.emptyText}>
                  暂无生成记录
                </ThemedText>
              </ThemedView>
            ) : (
              recentTasks.map((task) => (
                <TouchableOpacity key={task.id} style={styles.taskItem}>
                  <View style={[styles.taskIcon, { backgroundColor: theme.primary + '15' }]}>
                    <FontAwesome6
                      name={task.icon as any}
                      size={20}
                      color={theme.primary}
                    />
                  </View>
                  <View style={styles.taskInfo}>
                    <ThemedText variant="body" color={theme.textPrimary}>
                      {task.title}
                    </ThemedText>
                    <ThemedText variant="caption" color={theme.textMuted}>
                      {formatDate(task.createdAt)}
                    </ThemedText>
                  </View>
                  <FontAwesome6 name="chevron-right" size={16} color={theme.textMuted} />
                </TouchableOpacity>
              ))
            )}
          </View>
        </ThemedView>

        {/* Upgrade Banner */}
        {userSubscription === 'free' && (
          <TouchableOpacity
            style={[styles.upgradeBanner, { backgroundColor: theme.primary + '10', borderColor: theme.primary }]}
            onPress={() => router.push('/profile/upgrade')}
          >
            <View style={styles.upgradeContent}>
              <FontAwesome6 name="rocket" size={24} color={theme.primary} />
              <View style={styles.upgradeText}>
                <ThemedText variant="body" color={theme.textPrimary}>
                  升级到个人版
                </ThemedText>
                <ThemedText variant="caption" color={theme.textSecondary}>
                  解锁更多次数和高级功能
                </ThemedText>
              </View>
            </View>
            <FontAwesome6 name="arrow-right" size={20} color={theme.primary} />
          </TouchableOpacity>
        )}
      </ScrollView>
    </Screen>
  );
}
