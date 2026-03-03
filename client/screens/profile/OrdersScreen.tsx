import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { createStyles } from './OrdersStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

interface Order {
  id: string;
  subscription_type: string;
  amount: number;
  status: string;
  payment_method: string;
  transaction_id?: string;
  created_at: string;
  updated_at: string;
}

export default function OrdersScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/orders/user/demo-user-123/orders`);
      const data = await response.json();
      setOrders(data.orders || []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const getSubscriptionName = (type: string) => {
    switch (type) {
      case 'free':
        return '免费版';
      case 'personal':
        return '个人版';
      case 'enterprise':
        return '企业版';
      default:
        return type;
    }
  };

  const getSubscriptionPrice = (type: string) => {
    switch (type) {
      case 'personal':
        return 99;
      case 'enterprise':
        return 399;
      default:
        return 0;
    }
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'paid':
        return { text: '已支付', color: theme.success };
      case 'pending':
        return { text: '待支付', color: theme.textMuted };
      case 'failed':
        return { text: '支付失败', color: theme.error };
      case 'cancelled':
        return { text: '已取消', color: theme.textMuted };
      default:
        return { text: status, color: theme.textMuted };
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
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
            订单记录
          </ThemedText>
        </ThemedView>

        <ThemedView level="root" style={styles.content}>
          {loading ? (
            <ThemedView level="default" style={styles.loadingContainer}>
              <ThemedText variant="body" color={theme.textMuted}>
                加载中...
              </ThemedText>
            </ThemedView>
          ) : orders.length === 0 ? (
            <ThemedView level="default" style={styles.emptyContainer}>
              <FontAwesome6 name="receipt" size={48} color={theme.textMuted} />
              <ThemedText variant="body" color={theme.textSecondary} style={styles.emptyText}>
                暂无订单记录
              </ThemedText>
              <ThemedText variant="caption" color={theme.textMuted} style={styles.emptyHint}>
                升级套餐后，订单记录会显示在这里
              </ThemedText>
            </ThemedView>
          ) : (
            <View style={styles.list}>
              {orders.map((order) => {
                const statusInfo = getStatusInfo(order.status);
                return (
                  <View key={order.id} style={styles.item}>
                    <ThemedView level="default" style={styles.itemContent}>
                      <View style={styles.itemHeader}>
                        <ThemedText variant="h4" color={theme.textPrimary} style={styles.itemTitle}>
                          {getSubscriptionName(order.subscription_type)}
                        </ThemedText>
                        <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + '20' }]}>
                          <ThemedText variant="caption" color={statusInfo.color}>
                            {statusInfo.text}
                          </ThemedText>
                        </View>
                      </View>

                      <View style={styles.itemDetails}>
                        <View style={styles.detailRow}>
                          <ThemedText variant="caption" color={theme.textMuted}>
                            订单金额
                          </ThemedText>
                          <ThemedText variant="body" color={theme.textPrimary} style={styles.price}>
                            ¥{order.amount.toFixed(2)}
                          </ThemedText>
                        </View>

                        <View style={styles.detailRow}>
                          <ThemedText variant="caption" color={theme.textMuted}>
                            支付方式
                          </ThemedText>
                          <ThemedText variant="caption" color={theme.textSecondary}>
                            {order.payment_method === 'ZFB_YS' ? '支付宝扫码' : order.payment_method}
                          </ThemedText>
                        </View>

                        <View style={styles.detailRow}>
                          <ThemedText variant="caption" color={theme.textMuted}>
                            订单时间
                          </ThemedText>
                          <ThemedText variant="caption" color={theme.textSecondary}>
                            {formatDate(order.created_at)}
                          </ThemedText>
                        </View>
                      </View>

                      {order.transaction_id && (
                        <View style={styles.transactionRow}>
                          <ThemedText variant="caption" color={theme.textMuted}>
                            交易号
                          </ThemedText>
                          <ThemedText variant="caption" color={theme.textSecondary}>
                            {order.transaction_id}
                          </ThemedText>
                        </View>
                      )}
                    </ThemedView>
                  </View>
                );
              })}
            </View>
          )}
        </ThemedView>
      </ScrollView>
    </Screen>
  );
}
