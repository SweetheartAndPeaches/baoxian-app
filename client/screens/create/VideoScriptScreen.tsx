import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import CustomAlert from '@/components/CustomAlert';
import { createStyles } from './VideoScriptStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

export default function VideoScriptScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const [topic, setTopic] = useState('');
  const [productLink, setProductLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [script, setScript] = useState<any>(null);
  const [limits, setLimits] = useState<{ video: { used: number; limit: number } }>({ video: { used: 0, limit: 0 } });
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
        video: { used: data.video?.used || 0, limit: data.video?.limit || 0 },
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
    setTimeout(() => {
      console.log('[showAlert] 检查状态:', { alertVisible: true });
    }, 100);
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      showAlert('提示', '请输入主题');
      return;
    }

    // 检查生成次数限制
    console.log('[检查限制] video:', limits.video);

    if (limits.video.limit === 0) {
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

    if (limits.video.limit !== 999999 && limits.video.used >= limits.video.limit) {
      console.log('[限制检查] 次数用完，显示升级提示');
      showAlert(
        '生成次数已达上限',
        `您本月已使用 ${limits.video.used}/${limits.video.limit} 次短视频脚本生成额度。\n\n升级套餐即可解锁更多生成次数。`,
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
      const response = await fetch(`${API_BASE_URL}/api/v1/content/video-script`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: 'demo-user-123',
          topic,
          productLink: productLink.trim() || undefined,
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
        setScript(data.script);
        // 更新生成次数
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
              短视频脚本生成
            </ThemedText>
            <ThemedText variant="caption" color={theme.textMuted}>
              AI自动生成30-60秒专业脚本
            </ThemedText>
          </View>
        </ThemedView>

        {/* Input Form */}
        <ThemedView level="root" style={styles.form}>
          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            视频主题 *
          </ThemedText>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
            placeholder="例如：重疾险推广、养老规划等"
            placeholderTextColor={theme.textMuted}
            value={topic}
            onChangeText={setTopic}
            multiline
            numberOfLines={3}
          />

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            产品链接（可选）
          </ThemedText>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
            placeholder="输入产品链接，AI将根据产品信息生成更精准的脚本"
            placeholderTextColor={theme.textMuted}
            value={productLink}
            onChangeText={setProductLink}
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
                生成脚本
              </ThemedText>
            )}
          </TouchableOpacity>

          {/* 剩余次数提示 */}
          <View style={styles.limitHint}>
            <FontAwesome6 name="chart-simple" size={14} color={theme.textMuted} />
            <ThemedText variant="caption" color={theme.textMuted} style={styles.limitText}>
              本月剩余：{limits.video.limit === 999999 ? '无限制' : `${limits.video.limit - limits.video.used} 次`} / {limits.video.limit === 999999 ? '无限制' : `${limits.video.limit} 次`}
            </ThemedText>
            <TouchableOpacity onPress={() => router.push('/profile/upgrade')}>
              <ThemedText variant="caption" color={theme.primary}>
                升级
              </ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>

        {/* Result */}
        {script && (
          <ThemedView level="root" style={styles.result}>
            <ThemedText variant="h4" color={theme.textPrimary} style={styles.resultTitle}>
              生成的脚本
            </ThemedText>

            <ThemedView level="default" style={styles.scriptCard}>
              <ThemedText variant="h4" color={theme.textPrimary}>
                {script.title || '视频标题'}
              </ThemedText>
              <ThemedText variant="caption" color={theme.textMuted} style={styles.duration}>
                时长：{script.duration || '60秒'}
              </ThemedText>

              {script.sections?.map((section: any, index: number) => (
                <View key={index} style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <FontAwesome6 name="play" size={16} color={theme.primary} />
                    <ThemedText variant="body" color={theme.textPrimary} style={styles.sectionType}>
                      {section.type === 'opening' ? '开头吸引' : section.type === 'product' ? '产品亮点' : '结尾引导'}
                    </ThemedText>
                    <ThemedText variant="caption" color={theme.textMuted}>
                      ({section.duration}秒)
                    </ThemedText>
                  </View>
                  <ThemedText variant="body" color={theme.textSecondary} style={styles.sectionText}>
                    台词：{section.text}
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    画面：{section.visual}
                  </ThemedText>
                </View>
              ))}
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
