import React, { useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, TextInput, ActivityIndicator } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { createStyles } from './HelpStyles';

export default function HelpScreen() {
  const { theme, isDark } = useTheme();
  const router = useSafeRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [feedbackText, setFeedbackText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

  const handleContactSupport = () => {
    Alert.alert('联系客服', '客服电话：400-888-8888\n客服微信：ai-insurance\n\n工作时间：周一至周五 9:00-18:00');
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackText.trim()) {
      Alert.alert('提示', '请输入反馈内容');
      return;
    }

    setSubmitting(true);

    try {
      /**
       * 服务端文件：server/src/routes/feedback.ts
       * 接口：POST /api/v1/feedback
       * Body 参数：content: string
       */
      const response = await fetch(`${API_BASE_URL}/api/v1/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: feedbackText.trim() }),
      });

      const data = await response.json();

      if (data.success) {
        Alert.alert('提交成功', '感谢您的反馈，我们会尽快处理！');
        setFeedbackText('');
      } else {
        Alert.alert('提交失败', data.message || '请稍后重试');
      }
    } catch (error) {
      console.error('Failed to submit feedback:', error);
      Alert.alert('提交失败', '网络错误，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const faqItems = [
    {
      question: '如何升级套餐？',
      answer: '进入"我的"页面，点击"升级套餐"按钮，选择适合您的套餐并完成支付即可。',
    },
    {
      question: '生成次数如何计算？',
      answer: '每次成功生成内容（脚本、海报、文案、视频）都会消耗一次生成次数。不同套餐有不同的生成次数限制。',
    },
    {
      question: '生成的素材可以商用吗？',
      answer: '可以。您生成的所有素材均可用于商业用途，包括社交媒体、广告投放等。',
    },
    {
      question: '如何联系客服？',
      answer: '您可以通过"帮助与反馈"页面中的"联系客服"按钮，查看客服电话和微信联系方式。',
    },
    {
      question: '支持哪些支付方式？',
      answer: '目前支持支付宝支付，后续会开通更多支付方式。',
    },
  ];

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            帮助与反馈
          </ThemedText>
        </ThemedView>

        {/* 常见问题 */}
        <ThemedView level="default" style={styles.section}>
          <View style={styles.sectionHeader}>
            <FontAwesome6 name="circle-question" size={20} color={theme.primary} />
            <ThemedText variant="h4" color={theme.textPrimary}>
              常见问题
            </ThemedText>
          </View>

          {faqItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.faqItem}
              onPress={() => {
                Alert.alert(item.question, item.answer);
              }}
            >
              <View style={styles.faqQuestion}>
                <ThemedText variant="body" color={theme.textPrimary}>
                  {item.question}
                </ThemedText>
                <FontAwesome6 name="chevron-right" size={14} color={theme.textMuted} />
              </View>
            </TouchableOpacity>
          ))}
        </ThemedView>

        {/* 意见反馈 */}
        <ThemedView level="default" style={styles.section}>
          <View style={styles.sectionHeader}>
            <FontAwesome6 name="comment-dots" size={20} color={theme.primary} />
            <ThemedText variant="h4" color={theme.textPrimary}>
              意见反馈
            </ThemedText>
          </View>

          <View style={styles.feedbackContainer}>
            <TextInput
              style={[styles.feedbackInput, { color: theme.textPrimary, borderColor: theme.border }]}
              placeholder="请输入您的反馈意见或建议..."
              placeholderTextColor={theme.textMuted}
              value={feedbackText}
              onChangeText={setFeedbackText}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              editable={!submitting}
            />
            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: theme.primary, opacity: submitting ? 0.6 : 1 }]}
              onPress={handleSubmitFeedback}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={theme.buttonPrimaryText} size="small" />
              ) : (
                <ThemedText variant="body" color={theme.buttonPrimaryText}>
                  提交反馈
                </ThemedText>
              )}
            </TouchableOpacity>
          </View>
        </ThemedView>

        {/* 联系客服 */}
        <ThemedView level="default" style={styles.section}>
          <View style={styles.sectionHeader}>
            <FontAwesome6 name="headset" size={20} color={theme.primary} />
            <ThemedText variant="h4" color={theme.textPrimary}>
              联系客服
            </ThemedText>
          </View>

          <TouchableOpacity
            style={[styles.contactButton, { backgroundColor: theme.backgroundTertiary }]}
            onPress={handleContactSupport}
          >
            <FontAwesome6 name="phone" size={20} color={theme.textPrimary} />
            <ThemedText variant="body" color={theme.textPrimary} style={styles.contactText}>
              联系客服
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>

        {/* 使用指南 */}
        <ThemedView level="default" style={styles.section}>
          <View style={styles.sectionHeader}>
            <FontAwesome6 name="book-open" size={20} color={theme.primary} />
            <ThemedText variant="h4" color={theme.textPrimary}>
              使用指南
            </ThemedText>
          </View>

          <TouchableOpacity
            style={[styles.guideButton, { backgroundColor: theme.backgroundTertiary }]}
            onPress={() => router.push('/profile/guide')}
          >
            <FontAwesome6 name="file-lines" size={20} color={theme.textPrimary} />
            <ThemedText variant="body" color={theme.textPrimary} style={styles.guideText}>
              查看使用指南
            </ThemedText>
            <FontAwesome6 name="chevron-right" size={14} color={theme.textMuted} />
          </TouchableOpacity>
        </ThemedView>
      </ScrollView>
    </Screen>
  );
}
