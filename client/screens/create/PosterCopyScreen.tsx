import React, { useState } from 'react';
import { View, ScrollView, TextInput, TouchableOpacity, Alert, Image } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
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

  const handleGenerate = async () => {
    if (!productName.trim()) {
      Alert.alert('提示', '请输入产品名称');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/content/poster-copy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: 'demo-user-123',
          productName,
          theme: posterTheme || '产品推广',
          style: selectedStyle,
          length: selectedLength,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setCopy(data.copy);
      } else {
        Alert.alert('错误', data.error || '生成失败');
      }
    } catch (error: any) {
      Alert.alert('错误', error.message || '网络请求失败');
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
              一键生成专业海报文案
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
            placeholder="例如：儿童重疾险、百万医疗险等"
            placeholderTextColor={theme.textMuted}
            value={productName}
            onChangeText={setProductName}
          />

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            主题（可选）
          </ThemedText>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
            placeholder="例如：产品推广、理赔案例等"
            placeholderTextColor={theme.textMuted}
            value={posterTheme}
            onChangeText={setPosterTheme}
          />

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            文案风格
          </ThemedText>
          <View style={styles.styleOptions}>
            {STYLE_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.styleOption,
                  selectedStyle === option.id && {
                    backgroundColor: theme.primary + '15',
                    borderColor: theme.primary,
                  },
                ]}
                onPress={() => setSelectedStyle(option.id)}
              >
                <FontAwesome6
                  name="circle-check"
                  size={16}
                  color={selectedStyle === option.id ? theme.primary : theme.textMuted}
                />
                <View style={styles.styleOptionContent}>
                  <ThemedText variant="body" color={theme.textPrimary}>
                    {option.name}
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    {option.description}
                  </ThemedText>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            文案长度
          </ThemedText>
          <View style={styles.styleOptions}>
            {LENGTH_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.styleOption,
                  selectedLength === option.id && {
                    backgroundColor: theme.primary + '15',
                    borderColor: theme.primary,
                  },
                ]}
                onPress={() => setSelectedLength(option.id)}
              >
                <FontAwesome6
                  name="circle-check"
                  size={16}
                  color={selectedLength === option.id ? theme.primary : theme.textMuted}
                />
                <View style={styles.styleOptionContent}>
                  <ThemedText variant="body" color={theme.textPrimary}>
                    {option.name}
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    {option.description}
                  </ThemedText>
                </View>
              </TouchableOpacity>
            ))}
          </View>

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
        </ThemedView>

        {/* Result */}
        {copy && (
          <ThemedView level="root" style={styles.result}>
            <ThemedText variant="h4" color={theme.textPrimary} style={styles.resultTitle}>
              生成的海报
            </ThemedText>

            {/* 海报背景图预览 */}
            {copy.backgroundImageUrl && (
              <View style={styles.posterPreview}>
                <Image
                  source={{ uri: copy.backgroundImageUrl }}
                  style={styles.posterImage}
                  resizeMode="cover"
                />
                <TouchableOpacity
                  style={styles.downloadButton}
                  onPress={() => {
                    // TODO: 实现下载功能
                    Alert.alert('提示', '背景图已生成，可以用于设计海报');
                  }}
                >
                  <FontAwesome6 name="download" size={16} color={theme.buttonPrimaryText} />
                  <ThemedText variant="body" color={theme.buttonPrimaryText} style={{ marginLeft: 6 }}>
                    下载背景图
                  </ThemedText>
                </TouchableOpacity>
              </View>
            )}

            <ThemedView level="default" style={styles.copyCard}>
              <ThemedText variant="h3" color={theme.textPrimary} style={styles.copyTitle}>
                {copy.title || '海报标题'}
              </ThemedText>

              {copy.subtitle && (
                <ThemedText variant="body" color={theme.textSecondary} style={styles.copySubtitle}>
                  {copy.subtitle}
                </ThemedText>
              )}

              {copy.content && (
                <View style={styles.copyContent}>
                  {Array.isArray(copy.content) ? (
                    copy.content.map((item: string, index: number) => (
                      <View key={index} style={styles.copyItem}>
                        <FontAwesome6 name="star" size={12} color={theme.primary} />
                        <ThemedText variant="body" color={theme.textSecondary} style={{ marginLeft: 8 }}>
                          {item}
                        </ThemedText>
                      </View>
                    ))
                  ) : (
                    <ThemedText variant="body" color={theme.textSecondary}>
                      {copy.content}
                    </ThemedText>
                  )}
                </View>
              )}

              {copy.callToAction && (
                <View style={styles.callToAction}>
                  <FontAwesome6 name="hand-pointer" size={16} color={theme.primary} />
                  <ThemedText variant="body" color={theme.primary} style={{ marginLeft: 8 }}>
                    {copy.callToAction}
                  </ThemedText>
                </View>
              )}
            </ThemedView>
          </ThemedView>
        )}
      </ScrollView>
    </Screen>
  );
}

import { useMemo } from 'react';
