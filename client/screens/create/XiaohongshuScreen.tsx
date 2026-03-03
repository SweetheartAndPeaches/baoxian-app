import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import CustomAlert from '@/components/CustomAlert';
import { createStyles } from './XiaohongshuStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

const CONTENT_TYPES = [
  { id: 'product', name: '产品种草', icon: 'gift' },
  { id: 'guide', name: '避坑指南', icon: 'shield' },
  { id: 'story', name: '理赔故事', icon: 'heart' },
  { id: 'knowledge', name: '保险科普', icon: 'lightbulb' },
];

export default function XiaohongshuScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const [contentType, setContentType] = useState('product');
  const [keywords, setKeywords] = useState('');
  const [loading, setLoading] = useState(false);
  const [copy, setCopy] = useState<any>(null);
  const [limits, setLimits] = useState<{ xiaohongshu: { used: number; limit: number } }>({ xiaohongshu: { used: 0, limit: 0 } });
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
        xiaohongshu: { used: data.xiaohongshu?.used || 0, limit: data.xiaohongshu?.limit || 0 },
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
    if (!keywords.trim()) {
      showAlert('提示', '请输入关键词');
      return;
    }

    // 检查生成次数限制
    console.log('[检查限制] xiaohongshu:', limits.xiaohongshu);

    if (limits.xiaohongshu.limit === 0) {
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

    if (limits.xiaohongshu.limit !== 999999 && limits.xiaohongshu.used >= limits.xiaohongshu.limit) {
      console.log('[限制检查] 次数用完，显示升级提示');
      showAlert(
        '生成次数已达上限',
        `您本月已使用 ${limits.xiaohongshu.used}/${limits.xiaohongshu.limit} 次小红书文案生成额度。\n\n升级套餐即可解锁更多生成次数。`,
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
      const response = await fetch(`${API_BASE_URL}/api/v1/content/xiaohongshu-copy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: 'demo-user-123',
          contentType,
          keywords,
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

  const getContentTypeName = (typeId: string) => {
    const type = CONTENT_TYPES.find(t => t.id === typeId);
    return type?.name || typeId;
  };

  const getContentTypeIcon = (typeId: string) => {
    const type = CONTENT_TYPES.find(t => t.id === typeId);
    return type?.icon || 'hashtag';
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
              小红书文案生成
            </ThemedText>
            <ThemedText variant="caption" color={theme.textMuted}>
              生成符合平台风格的内容
            </ThemedText>
          </View>
        </ThemedView>

        {/* Input Form */}
        <ThemedView level="root" style={styles.form}>
          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            内容类型
          </ThemedText>
          <View style={styles.contentTypes}>
            {CONTENT_TYPES.map((type) => (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.contentType,
                  contentType === type.id && {
                    backgroundColor: theme.primary + '15',
                    borderColor: theme.primary,
                  },
                ]}
                onPress={() => setContentType(type.id)}
              >
                <FontAwesome6
                  name={type.icon as any}
                  size={20}
                  color={contentType === type.id ? theme.primary : theme.textSecondary}
                />
                <ThemedText
                  variant="small"
                  color={contentType === type.id ? theme.primary : theme.textSecondary}
                >
                  {type.name}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            关键词 *
          </ThemedText>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
            placeholder="例如：儿童重疾险、教育金等"
            placeholderTextColor={theme.textMuted}
            value={keywords}
            onChangeText={setKeywords}
          />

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
              本月剩余：{limits.xiaohongshu.limit === 999999 ? '无限制' : `${limits.xiaohongshu.limit - limits.xiaohongshu.used} 次`} / {limits.xiaohongshu.limit === 999999 ? '无限制' : `${limits.xiaohongshu.limit} 次`}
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
              <ThemedText variant="h4" color={theme.textPrimary} style={styles.copyTitle}>
                {copy.title || '小红书笔记'}
              </ThemedText>

              <View style={styles.copyTags}>
                <FontAwesome6 name="hashtag" size={14} color={theme.primary} />
                <ThemedText variant="caption" color={theme.primary} style={{ marginLeft: 4 }}>
                  {getContentTypeName(contentType)}
                </ThemedText>
              </View>

              {copy.content && (
                <ThemedText variant="body" color={theme.textSecondary} style={styles.copyContent}>
                  {copy.content}
                </ThemedText>
              )}

              {copy.tags && (
                <View style={styles.tagsContainer}>
                  {copy.tags.map((tag: string, index: number) => (
                    <View key={index} style={[styles.tag, { backgroundColor: theme.primary + '15' }]}>
                      <ThemedText variant="caption" color={theme.primary}>
                        {tag}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              )}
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
