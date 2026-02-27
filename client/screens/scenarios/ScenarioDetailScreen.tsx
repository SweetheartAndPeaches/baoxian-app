import React, { useEffect, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';
import { createStyles } from './ScenarioDetailStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

export default function ScenarioDetailScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const { id } = useSafeSearchParams<{ id: string }>();
  const [scenario, setScenario] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchScenario(id);
    }
  }, [id]);

  const fetchScenario = async (scenarioId: string) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/scenarios/${scenarioId}?userId=demo-user-123`);
      const data = await response.json();
      setScenario(data.scenario);
    } catch (error) {
      console.error('Failed to fetch scenario:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
        <View style={styles.loadingContainer}>
          <ThemedText variant="body" color={theme.textMuted}>
            加载中...
          </ThemedText>
        </View>
      </Screen>
    );
  }

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            {scenario?.title}
          </ThemedText>
          {scenario?.target_customer_type && (
            <ThemedText variant="caption" color={theme.textMuted}>
              适用客户：{scenario.target_customer_type}
            </ThemedText>
          )}
        </ThemedView>

        {/* Scenario Content */}
        {scenario && (
          <View style={styles.content}>
            {scenario.opening && (
              <ThemedView level="default" style={styles.section}>
                <ThemedText variant="h4" color={theme.textPrimary} style={styles.sectionTitle}>
                  开场白
                </ThemedText>
                <ThemedText variant="body" color={theme.textSecondary}>
                  {scenario.opening}
                </ThemedText>
              </ThemedView>
            )}

            {scenario.core_logic && (
              <ThemedView level="default" style={styles.section}>
                <ThemedText variant="h4" color={theme.textPrimary} style={styles.sectionTitle}>
                  核心逻辑
                </ThemedText>
                <ThemedText variant="body" color={theme.textSecondary}>
                  {scenario.core_logic}
                </ThemedText>
              </ThemedView>
            )}

            {scenario.response && (
              <ThemedView level="default" style={styles.section}>
                <ThemedText variant="h4" color={theme.textPrimary} style={styles.sectionTitle}>
                  常见回应
                </ThemedText>
                <ThemedText variant="body" color={theme.textSecondary}>
                  {scenario.response}
                </ThemedText>
              </ThemedView>
            )}

            {scenario.ending && (
              <ThemedView level="default" style={styles.section}>
                <ThemedText variant="h4" color={theme.textPrimary} style={styles.sectionTitle}>
                  结束语
                </ThemedText>
                <ThemedText variant="body" color={theme.textSecondary}>
                  {scenario.ending}
                </ThemedText>
              </ThemedView>
            )}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

import { useMemo } from 'react';
