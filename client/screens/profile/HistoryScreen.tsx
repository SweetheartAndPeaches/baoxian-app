import React from 'react';
import { View, ScrollView } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { createStyles } from './HistoryStyles';

export default function HistoryScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            生成历史
          </ThemedText>
        </ThemedView>
        <ThemedView level="root" style={styles.content}>
          <ThemedText variant="body" color={theme.textSecondary}>
            暂无历史记录
          </ThemedText>
        </ThemedView>
      </ScrollView>
    </Screen>
  );
}

import { useMemo } from 'react';
