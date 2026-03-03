import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TextInput, TouchableOpacity, Image } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import CustomAlert from '@/components/CustomAlert';
import { createStyles } from './PosterCopyStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

const STYLE_OPTIONS = [
  { id: 'warm', name: '温馨', description: '柔和、温暖，适合家庭保障' },
  { id: 'professional', name: '专业', description: '严谨、权威，适合高端产品' },
  { id: 'urgent', name: '紧迫感', description: '强调时间窗口，适合活动' },
];

const LENGTH_OPTIONS = [
  { id: 'short', name: '短文案', description: '50-80字，简洁有力', words: '50-80字' },
  { id: 'medium', name: '中文案', description: '100-150字，内容丰富', words: '100-150字' },
  { id: 'long', name: '长文案', description: '200-300字，详细介绍', words: '200-300字' },
];

export default function PosterCopyScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const [productName, setProductName] = useState('');
  const [posterTheme, setPosterTheme] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('warm');
  const [selectedLength, setSelectedLength] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [copy, setCopy] = useState<any>(null);
  const [limits, setLimits] = useState<{ poster: { used: number; limit: number } }>({ poster: { used: 0, limit: 0 } });
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{ title: string; message: string; buttons?: any[] }>({ title: '', message: '' });

  useEffect(() => {
    fetchLimits();
  }, []);

  const fetchLimits = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/users/demo-user-123/limits`);
      const data = await response.json();
      setLimits({
        poster: { used: data.poster?.used || 0, limit: data.poster?.limit || 0 },
      });
    } catch (error) {
      console.error('Failed to fetch limits:', error);
    }
  };

  const showAlert = (title: string, message: string, buttons?: any[]) => {
    console.log('[showAlert] 调用 showAlert:', { title, message, buttons });
    setAlertConfig({ title, message, buttons });
    console.log('[showAlert] 设置 alertConfig 完成');
    setAlertVisible(true);
    console.log('[showAlert] 设置 alertVisible 为 true');
  };

  const handleGenerate = async () => {
    if (!productName.trim()) {
      showAlert('提示', '请输入产品名称');
      return;
    }

    // 检查生成次数限制
    console.log('[检查限制] poster:', limits.poster);

    if (limits.poster.limit === 0) {
      console.log('[限制检查] 未订阅，显示订阅提示');
      showAlert(
        '请先订阅',
        '您当前未订阅任何套餐，无法使用生成功能。\n\n请升级套餐后继续使用。',
        [
          { text: '取消', style: 'cancel' },
          {
            text: '升级套餐',
            onPress: () => {
              setAlertVisible(false);
              router.push('/profile/upgrade');
            },
          },
        ]
      );
      return;
    }

    if (limits.poster.limit !== 999999 && limits.poster.used >= limits.poster.limit) {
      console.log('[限制检查] 次数用完，显示升级提示');
      showAlert(
        '生成次数已达上限',
        `您本月已使用 ${limits.poster.used}/${limits.poster.limit} 次海报文案生成额度。\n\n升级套餐即可解锁更多生成次数。`,
        [
          { text: '取消', style: 'cancel' },
          {
            text: '升级套餐',
            onPress: () => {
              setAlertVisible(false);
              router.push('/profile/upgrade');
            },
          },
        ]
      );
      return;
    }

    console.log('[限制检查] 通过，开始生成');
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/content/poster-copy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: 'demo-user-123',
          productName: productName.trim(),
          theme: posterTheme.trim() || undefined,
          style: selectedStyle,
          length: selectedLength,
        }),
      });

      console.log('[生成请求] 响应状态:', response.status, response.ok);

      if (!response.ok) {
        let errorMsg = `请求失败 (${response.status})`;
        try {
          const errorData = await response.json();
          console.log('[生成请求] 错误数据:', errorData);
          errorMsg = errorData.error || errorMsg;
        } catch (e) {
          console.log('[生成请求] 解析错误失败:', e);
        }
        console.log('[生成请求] 显示错误提示:', errorMsg);
        showAlert('错误', errorMsg);
        return;
      }

      const data = await response.json();
      console.log('[生成请求] 成功响应:', data);
      if (data.success) {
        setCopy(data.copy);
        fetchLimits();
      } else {
        console.log('[生成请求] 业务错误:', data.error);
        showAlert('错误', data.error || '生成失败');
      }
    } catch (error: any) {
      console.log('[生成请求] 网络错误:', error);
      showAlert('错误', error.message || '网络请求失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <ThemedView level="root" style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <FontAwesome6 name="arrow-left" size={20} color={theme.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <ThemedText variant="h3" color={theme.textPrimary}>
              海报文案生成
            </ThemedText>
            <ThemedText variant="caption" color={theme.textMuted}>
              AI自动生成吸引眼球的推广文案
            </ThemedText>
          </View>
        </ThemedView>

        {/* Input Form */}
        <ThemedView level="root" style={styles.form}>
          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            产品名称 *
          </ThemedText>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
            placeholder="例如：百万医疗险、重疾险等"
            placeholderTextColor={theme.textMuted}
            value={productName}
            onChangeText={setProductName}
          />

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            主题方向（可选）
          </ThemedText>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
            placeholder="例如：健康保障、财富增值等"
            placeholderTextColor={theme.textMuted}
            value={posterTheme}
            onChangeText={setPosterTheme}
          />

          {/* 风格选择 */}
          <ThemedView level="default" style={styles.optionsContainer}>
            <ThemedText variant="body" color={theme.textPrimary} style={styles.optionsTitle}>
              文案风格
            </ThemedText>
            <View style={styles.optionsGrid}>
              {STYLE_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.optionCard,
                    selectedStyle === option.id && styles.optionCardSelected,
                    selectedStyle === option.id && { borderColor: theme.primary },
                  ]}
                  onPress={() => setSelectedStyle(option.id)}
                >
                  <ThemedText variant="body" color={selectedStyle === option.id ? theme.primary : theme.textPrimary}>
                    {option.name}
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    {option.description}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
          </ThemedView>

          {/* 字数选择 */}
          <ThemedView level="default" style={styles.optionsContainer}>
            <ThemedText variant="body" color={theme.textPrimary} style={styles.optionsTitle}>
              文案字数
            </ThemedText>
            <View style={styles.optionsGrid}>
              {LENGTH_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.optionCard,
                    selectedLength === option.id && styles.optionCardSelected,
                    selectedLength === option.id && { borderColor: theme.primary },
                  ]}
                  onPress={() => setSelectedLength(option.id)}
                >
                  <ThemedText variant="body" color={selectedLength === option.id ? theme.primary : theme.textPrimary}>
                    {option.name}
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    {option.words}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
          </ThemedView>

          <TouchableOpacity
            style={[styles.generateButton, { backgroundColor: theme.primary }]}
            onPress={handleGenerate}
            disabled={loading}
          >
            {loading ? (
              <ThemedText variant="body" color={theme.buttonPrimaryText}>
                生成中...
              </ThemedText>
            ) : (
              <ThemedText variant="body" color={theme.buttonPrimaryText}>
                生成文案
              </ThemedText>
            )}
          </TouchableOpacity>

          {/* 剩余次数提示 */}
          <View style={styles.limitHint}>
            <FontAwesome6 name="chart-simple" size={14} color={theme.textMuted} />
            <ThemedText variant="caption" color={theme.textMuted} style={styles.limitText}>
              本月剩余：{limits.poster.limit === 999999 ? '无限制' : `${limits.poster.limit - limits.poster.used} 次`} / {limits.poster.limit === 999999 ? '无限制' : `${limits.poster.limit} 次`}
            </ThemedText>
            <TouchableOpacity onPress={() => router.push('/profile/upgrade')}>
              <ThemedText variant="caption" color={theme.primary}>
                升级
              </ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>

        {/* Result */}
        {copy && (
          <ThemedView level="root" style={styles.result}>
            <ThemedText variant="h4" color={theme.textPrimary} style={styles.resultTitle}>
              生成的文案
            </ThemedText>

            <ThemedView level="default" style={styles.copyCard}>
              {copy.imageUrl && (
                <Image source={{ uri: copy.imageUrl }} style={styles.backgroundImage} resizeMode="cover" />
              )}
              <View style={styles.copyContent}>
                <ThemedText variant="h4" color={theme.textPrimary}>
                  {copy.headline}
                </ThemedText>
                <ThemedText variant="body" color={theme.textSecondary} style={styles.copyText}>
                  {copy.body}
                </ThemedText>
                <ThemedText variant="caption" color={theme.primary} style={styles.cta}>
                  {copy.cta}
                </ThemedText>
              </View>
            </ThemedView>
          </ThemedView>
        )}
      </ScrollView>

      <CustomAlert
        visible={alertVisible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttons={alertConfig.buttons}
        onClose={() => setAlertVisible(false)}
      />
    </Screen>
  );
}
