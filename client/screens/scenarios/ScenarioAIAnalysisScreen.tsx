import React, { useState, useMemo } from 'react';
import { View, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import RNSSE from 'react-native-sse';
import { createStyles } from './ScenarioAIAnalysisStyles';
import { Spacing } from '@/constants/theme';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

export default function ScenarioAIAnalysisScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();

  const [customerSituation, setCustomerSituation] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [productFocus, setProductFocus] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState('');
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!customerSituation.trim()) {
      setError('请输入客户场景描述');
      return;
    }

    setLoading(true);
    setError('');
    setAnalysisResult('');

    try {
      const sse = new RNSSE(`${API_BASE_URL}/api/v1/scenarios/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: 'demo-user-123',
          customerSituation,
          targetAudience,
          productFocus,
        }),
      });

      sse.addEventListener('message', (event: any) => {
        if (event.data === '[DONE]') {
          sse.close();
          setLoading(false);
          return;
        }

        setAnalysisResult((prev) => prev + event.data);
      });

      sse.addEventListener('error', (event: any) => {
        console.error('SSE Error:', event);
        setError('分析失败，请稍后重试');
        setLoading(false);
        sse.close();
      });

      // 设置超时
      const timeout = setTimeout(() => {
        if (loading) {
          setError('请求超时，请稍后重试');
          setLoading(false);
          sse.close();
        }
      }, 120000); // 2分钟超时

      sse.addEventListener('close', () => {
        clearTimeout(timeout);
        setLoading(false);
      });
    } catch (err: any) {
      console.error('Analysis error:', err);
      setError(err.message || '分析失败，请稍后重试');
      setLoading(false);
    }
  };

  const renderFormattedResult = () => {
    if (!analysisResult) return null;

    // 简单的格式化处理，实际可以使用更复杂的Markdown解析库
    const lines = analysisResult.split('\n');
    const sections: any[] = [];
    let currentSection: any = null;

    lines.forEach((line, index) => {
      // 检测章节标题（例如：【场景分析】）
      if (line.match(/^【.*】$/)) {
        if (currentSection) {
          sections.push(currentSection);
        }
        currentSection = {
          title: line.replace(/【|】/g, ''),
          content: [],
        };
      } else if (currentSection && line.trim()) {
        currentSection.content.push(line);
      }
    });

    if (currentSection) {
      sections.push(currentSection);
    }

    return sections.map((section, sectionIndex) => (
      <ThemedView key={sectionIndex} level="default" style={styles.resultSection}>
        <ThemedText variant="h4" color={theme.primary} style={styles.resultSectionTitle}>
          {section.title}
        </ThemedText>
        {section.content.map((content: string, contentIndex: number) => (
          <ThemedText
            key={contentIndex}
            variant="body"
            color={theme.textSecondary}
            style={styles.resultSectionContent}
          >
            {content}
          </ThemedText>
        ))}
      </ThemedView>
    ));
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <ThemedView level="root" style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <FontAwesome6 name="arrow-left" size={20} color={theme.textPrimary} />
            </TouchableOpacity>
            <View style={styles.headerContent}>
              <ThemedText variant="h3" color={theme.textPrimary}>
                AI场景分析
              </ThemedText>
              <ThemedText variant="caption" color={theme.textMuted}>
                智能分析您的客户场景
              </ThemedText>
            </View>
          </ThemedView>

          {/* Form */}
          <ThemedView level="root" style={styles.form}>
            <View style={styles.inputGroup}>
              <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
                客户场景描述 <ThemedText variant="caption" color={theme.error}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { borderColor: theme.border, color: theme.textPrimary },
                ]}
                placeholder="例如：客户是35岁女性，已婚有孩子，对健康险有兴趣但觉得保费太贵"
                placeholderTextColor={theme.textMuted}
                value={customerSituation}
                onChangeText={setCustomerSituation}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.inputGroup}>
              <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
                目标客户类型（可选）
              </ThemedText>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
                placeholder="例如：中产家庭、小微企业主、自由职业者"
                placeholderTextColor={theme.textMuted}
                value={targetAudience}
                onChangeText={setTargetAudience}
              />
            </View>

            <View style={styles.inputGroup}>
              <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
                产品方向（可选）
              </ThemedText>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
                placeholder="例如：重疾险、百万医疗险、年金险"
                placeholderTextColor={theme.textMuted}
                value={productFocus}
                onChangeText={setProductFocus}
              />
            </View>

            {error ? (
              <View style={[styles.errorContainer, { backgroundColor: theme.error + '15' }]}>
                <FontAwesome6 name="circle-exclamation" size={16} color={theme.error} />
                <ThemedText variant="caption" color={theme.error} style={{ marginLeft: Spacing.sm }}>
                  {error}
                </ThemedText>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.analyzeButton, { backgroundColor: theme.primary }]}
              onPress={handleAnalyze}
              disabled={loading}
            >
              {loading ? (
                <View style={styles.loadingContainer}>
                  <FontAwesome6 name="spinner" size={16} color={theme.buttonPrimaryText} />
                  <ThemedText
                    variant="body"
                    color={theme.buttonPrimaryText}
                    style={{ marginLeft: Spacing.sm }}
                  >
                    分析中...
                  </ThemedText>
                </View>
              ) : (
                <View style={styles.buttonContent}>
                  <FontAwesome6 name="robot" size={16} color={theme.buttonPrimaryText} />
                  <ThemedText
                    variant="body"
                    color={theme.buttonPrimaryText}
                    style={{ marginLeft: Spacing.sm }}
                  >
                    开始AI分析
                  </ThemedText>
                </View>
              )}
            </TouchableOpacity>

            {/* Tips */}
            <ThemedView level="tertiary" style={styles.tipsContainer}>
              <FontAwesome6 name="lightbulb" size={14} color={theme.accent} />
              <ThemedText variant="caption" color={theme.textSecondary} style={{ marginLeft: Spacing.sm }}>
                小贴士：描述越详细，分析结果越精准。建议包含客户年龄、职业、家庭状况、痛点等信息。
              </ThemedText>
            </ThemedView>
          </ThemedView>

          {/* Result */}
          {analysisResult || loading ? (
            <ThemedView level="root" style={styles.result}>
              <ThemedText variant="h4" color={theme.textPrimary} style={styles.resultTitle}>
                分析结果
              </ThemedText>

              {loading && !analysisResult ? (
                <View style={styles.loadingResultContainer}>
                  <FontAwesome6 name="wand-magic-sparkles" size={40} color={theme.primary} />
                  <ThemedText variant="body" color={theme.textSecondary} style={{ marginTop: Spacing.md }}>
                    AI正在分析您的场景...
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted} style={{ marginTop: Spacing.sm }}>
                    预计需要10-30秒
                  </ThemedText>
                </View>
              ) : (
                <View style={styles.resultContent}>
                  {renderFormattedResult()}
                </View>
              )}
            </ThemedView>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
