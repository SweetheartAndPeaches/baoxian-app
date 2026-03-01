import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { createStyles } from './FavoritesStyles';
import { Alert } from 'react-native';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

interface FavoriteItem {
  id: string;
  targetType: string;
  targetId: string;
  detail: {
    id: string;
    title: string;
    contentType?: string;
    description?: string;
    type?: string;
    createdAt?: string;
    resultData?: any;
  };
  createdAt: string;
}

export default function FavoritesScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchFavorites();
  }, []);

  const fetchFavorites = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/favorites/demo-user-123`);
      const data = await response.json();
      setFavorites(data.favorites || []);
    } catch (error) {
      console.error('Failed to fetch favorites:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchFavorites();
  };

  const handleRemoveFavorite = async (favoriteId: string) => {
    Alert.alert(
      '确认删除',
      '确定要删除这个收藏吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${API_BASE_URL}/api/v1/favorites/${favoriteId}`, {
                method: 'DELETE',
              });
              const data = await response.json();
              if (data.success) {
                setFavorites(prev => prev.filter(f => f.id !== favoriteId));
              }
            } catch (error) {
              Alert.alert('错误', '删除失败');
            }
          },
        },
      ]
    );
  };

  const getTypeInfo = (type: string) => {
    switch (type) {
      case 'content':
        return { name: '生成内容', icon: 'file-lines' };
      case 'template':
        return { name: '模板', icon: 'clone' };
      case 'scenario':
        return { name: '场景', icon: 'location-dot' };
      default:
        return { name: '收藏', icon: 'bookmark' };
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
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
            我的收藏
          </ThemedText>
        </ThemedView>

        <ThemedView level="root" style={styles.content}>
          {loading ? (
            <ThemedView level="default" style={styles.loadingContainer}>
              <ThemedText variant="body" color={theme.textMuted}>
                加载中...
              </ThemedText>
            </ThemedView>
          ) : favorites.length === 0 ? (
            <ThemedView level="default" style={styles.emptyContainer}>
              <FontAwesome6 name="bookmark" size={48} color={theme.textMuted} />
              <ThemedText variant="body" color={theme.textSecondary} style={styles.emptyText}>
                暂无收藏内容
              </ThemedText>
              <ThemedText variant="caption" color={theme.textMuted} style={styles.emptyHint}>
                在生成内容后，点击收藏按钮即可添加到这里
              </ThemedText>
            </ThemedView>
          ) : (
            <View style={styles.list}>
              {favorites.map((item) => {
                const typeInfo = getTypeInfo(item.targetType);
                return (
                  <TouchableOpacity key={item.id} style={styles.item}>
                    <ThemedView level="default" style={styles.itemContent}>
                      <View style={styles.itemHeader}>
                        <View style={styles.itemType}>
                          <FontAwesome6 name={typeInfo.icon as any} size={14} color={theme.primary} />
                          <ThemedText variant="caption" color={theme.textSecondary} style={{ marginLeft: 6 }}>
                            {typeInfo.name}
                          </ThemedText>
                        </View>
                        <TouchableOpacity
                          style={styles.deleteButton}
                          onPress={() => handleRemoveFavorite(item.id)}
                        >
                          <FontAwesome6 name="trash-can" size={16} color={theme.error} />
                        </TouchableOpacity>
                      </View>

                      <ThemedText variant="body" color={theme.textPrimary} style={styles.itemTitle}>
                        {item.detail.title}
                      </ThemedText>

                      {item.detail.description && (
                        <ThemedText
                          variant="caption"
                          color={theme.textSecondary}
                          numberOfLines={2}
                          style={styles.itemDescription}
                        >
                          {item.detail.description}
                        </ThemedText>
                      )}

                      {item.detail.contentType && (
                        <View style={styles.contentTypeBadge}>
                          <ThemedText variant="caption" color={theme.textMuted}>
                            {item.detail.contentType}
                          </ThemedText>
                        </View>
                      )}

                      <ThemedText variant="caption" color={theme.textMuted} style={styles.itemDate}>
                        收藏于 {formatDate(item.createdAt)}
                      </ThemedText>
                    </ThemedView>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </ThemedView>
      </ScrollView>
    </Screen>
  );
}
