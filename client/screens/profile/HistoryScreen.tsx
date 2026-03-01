import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { createStyles } from './HistoryStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

interface HistoryRecord {
  id: string;
  name: string;
  icon: string;
  title: string;
  content: string;
  createdAt: string;
  hasWatermark: boolean;
}

export default function HistoryScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/content/demo-user-123/history?limit=50`);
      const data = await response.json();
      setRecords(data.records || []);
    } catch (error) {
      console.error('Failed to fetch history:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchHistory();
  };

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
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      >
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            生成历史
          </ThemedText>
        </ThemedView>

        <ThemedView level="root" style={styles.content}>
          {loading ? (
            <ThemedView level="default" style={styles.loadingContainer}>
              <ThemedText variant="body" color={theme.textMuted}>
                加载中...
              </ThemedText>
            </ThemedView>
          ) : records.length === 0 ? (
            <ThemedView level="default" style={styles.emptyContainer}>
              <FontAwesome6 name="clock-rotate-left" size={48} color={theme.textMuted} />
              <ThemedText variant="body" color={theme.textSecondary} style={styles.emptyText}>
                暂无历史记录
              </ThemedText>
            </ThemedView>
          ) : (
            <View style={styles.list}>
              {records.map((record) => (
                <TouchableOpacity key={record.id} style={styles.item}>
                  <ThemedView level="default" style={styles.itemContent}>
                    <View style={styles.itemHeader}>
                      <View style={styles.itemType}>
                        <FontAwesome6 name={record.icon as any} size={16} color={theme.primary} />
                        <ThemedText variant="caption" color={theme.textSecondary} style={{ marginLeft: 6 }}>
                          {record.name}
                        </ThemedText>
                      </View>
                      <ThemedText variant="caption" color={theme.textMuted}>
                        {formatDate(record.createdAt)}
                      </ThemedText>
                    </View>

                    <ThemedText variant="body" color={theme.textPrimary} style={styles.itemTitle}>
                      {record.title}
                    </ThemedText>

                    {record.content && typeof record.content === 'string' && (
                      <ThemedText
                        variant="caption"
                        color={theme.textSecondary}
                        numberOfLines={2}
                        style={styles.itemPreview}
                      >
                        {record.content}
                      </ThemedText>
                    )}

                    {record.hasWatermark && (
                      <View style={styles.watermarkBadge}>
                        <ThemedText variant="caption" color={theme.textMuted}>
                          免费版
                        </ThemedText>
                      </View>
                    )}
                  </ThemedView>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ThemedView>
      </ScrollView>
    </Screen>
  );
}
