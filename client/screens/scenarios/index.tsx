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

const CATEGORIES = [
  { id: 'all', name: '全部' },
  { id: 'acquisition', name: '获客破冰' },
  { id: 'prospecting', name: '需求挖掘' },
  { id: 'product', name: '产品讲解' },
  { id: 'objection', name: '异议处理' },
  { id: 'closing', name: '促成与转介绍' },
];

export default function ScenariosScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [scenarios, setScenarios] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchScenarios();
  }, [selectedCategory]);

  const fetchScenarios = async () => {
    setLoading(true);
    try {
      const url = selectedCategory === 'all'
        ? `${API_BASE_URL}/api/v1/scenarios?userId=demo-user-123`
        : `${API_BASE_URL}/api/v1/scenarios?category=${selectedCategory}&userId=demo-user-123`;

      const response = await fetch(url);
      const data = await response.json();
      setScenarios(data.scenarios || []);
    } catch (error) {
      console.error('Failed to fetch scenarios:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryName = (categoryId: string) => {
    const category = CATEGORIES.find(c => c.id === categoryId);
    return category?.name || categoryId;
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <View style={{ flex: 1 }}>
        {/* Header */}
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            场景话术库
          </ThemedText>
          <ThemedText variant="caption" color={theme.textMuted}>
            覆盖全流程的营销场景支持
          </ThemedText>
        </ThemedView>

        {/* AI Analysis Banner */}
        <TouchableOpacity
          style={[styles.aiBanner, { borderColor: theme.primary, backgroundColor: theme.primary + '10' }]}
          onPress={() => router.push('/scenarios/ai-analysis')}
        >
          <View style={styles.aiBannerContent}>
            <View style={[styles.aiIcon, { backgroundColor: theme.primary }]}>
              <FontAwesome6 name="robot" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.aiBannerText}>
              <ThemedText variant="h4" color={theme.textPrimary} style={styles.aiBannerTitle}>
                AI场景分析
              </ThemedText>
              <ThemedText variant="caption" color={theme.textSecondary}>
                输入您的客户场景，AI为您生成专业话术
              </ThemedText>
            </View>
          </View>
          <FontAwesome6 name="chevron-right" size={20} color={theme.primary} />
        </TouchableOpacity>

        {/* Category Filter */}
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
          {CATEGORIES.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryChip,
                selectedCategory === category.id && {
                  backgroundColor: theme.primary,
                },
              ]}
              onPress={() => setSelectedCategory(category.id)}
            >
              <ThemedText
                variant="caption"
                color={selectedCategory === category.id ? theme.buttonPrimaryText : theme.textSecondary}
              >
                {category.name}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </ScrollView>
        </View>

        {/* Scenario List */}
        <ScrollView contentContainerStyle={styles.scenarioList}>
          {loading ? (
            <ThemedText variant="body" color={theme.textMuted} style={styles.loadingText}>
              加载中...
            </ThemedText>
          ) : scenarios.length === 0 ? (
            <ThemedText variant="body" color={theme.textMuted} style={styles.emptyText}>
              暂无场景数据
            </ThemedText>
          ) : (
            scenarios.map((scenario) => (
              <TouchableOpacity
                key={scenario.id}
                style={[styles.scenarioCard, { borderColor: theme.borderLight }]}
                onPress={() => router.push(`/scenarios/${scenario.id}`)}
              >
                <View style={styles.scenarioHeader}>
                  <View style={styles.scenarioCategory}>
                    <FontAwesome6 name="tag" size={12} color={theme.primary} />
                    <ThemedText variant="caption" color={theme.primary} style={{ marginLeft: 4 }}>
                      {getCategoryName(scenario.category)}
                    </ThemedText>
                  </View>
                  {scenario.is_premium && (
                    <View style={styles.premiumBadge}>
                      <FontAwesome6 name="lock" size={12} color="#F59E0B" />
                      <ThemedText variant="caption" color="#F59E0B" style={{ marginLeft: 4 }}>
                        付费
                      </ThemedText>
                    </View>
                  )}
                </View>

                <ThemedText variant="h4" color={theme.textPrimary} style={styles.scenarioTitle}>
                  {scenario.title}
                </ThemedText>

                {scenario.description && (
                  <ThemedText variant="caption" color={theme.textSecondary} style={styles.scenarioDesc} numberOfLines={2}>
                    {scenario.description}
                  </ThemedText>
                )}

                <View style={styles.scenarioFooter}>
                  <FontAwesome6 name="book-open" size={14} color={theme.textMuted} />
                  <ThemedText variant="caption" color={theme.textMuted}>
                    查看话术
                  </ThemedText>
                  <FontAwesome6 name="chevron-right" size={14} color={theme.textMuted} />
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </View>
    </Screen>
  );
}
