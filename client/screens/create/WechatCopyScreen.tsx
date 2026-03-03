import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import CustomAlert from '@/components/CustomAlert';
import { createStyles } from './WechatCopyStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

const COPY_TYPES = [
  {
    id: 'moments',
    name: '朋友圈',
    description: '适合图文分享，配图+短文案',
    icon: 'users',
  },
  {
    id: 'group',
    name: '微信群发',
    description: '适合群聊推广，简洁有力',
    icon: 'paper-plane',
  },
  {
    id: 'article',
    name: '公众号',
    description: '适合长文内容，专业详细',
    icon: 'newspaper',
  },
];

export default function WechatCopyScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const [copyType, setCopyType] = useState('moments');
  const [productName, setProductName] = useState('');
  const [keywords, setKeywords] = useState('');
  const [loading, setLoading] = useState(false);
  const [copy, setCopy] = useState<any>(null);
  const [limits, setLimits] = useState<{ wechat: { used: number; limit: number } }>({ wechat: { used: 0, limit: 0 } });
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
        wechat: { used: data.wechat?.used || 0, limit: data.wechat?.limit || 0 },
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
    if (!productName.trim() && !keywords.trim()) {
      showAlert('提示', '请输入产品名称或关键词');
      return;
    }

    // 检查生成次数限制
    console.log('[检查限制] wechat:', limits.wechat);

    if (limits.wechat.limit === 0) {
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

    if (limits.wechat.limit !== 999999 && limits.wechat.used >= limits.wechat.limit) {
      console.log('[限制检查] 次数用完，显示升级提示');
      showAlert(
        '生成次数已达上限',
        `您本月已使用 ${limits.wechat.used}/${limits.wechat.limit} 次微信文案生成额度。\n\n升级套餐即可解锁更多生成次数。`,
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
      const response = await fetch(`${API_BASE_URL}/api/v1/content/wechat-copy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: 'demo-user-123',
          copyType,
          productName,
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

  const getCopyTypeName = (typeId: string) => {
    const type = COPY_TYPES.find(t => t.id === typeId);
    return type?.name || typeId;
  };

  const getCopyTypeIcon = (typeId: string) => {
    const type = COPY_TYPES.find(t => t.id === typeId);
    return type?.icon || 'message';
  };

  const getCopyTypeDescription = (typeId: string) => {
    const type = COPY_TYPES.find(t => t.id === typeId);
    return type?.description || '';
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
              微信文案生成
            </ThemedText>
            <ThemedText variant="caption" color={theme.textMuted}>
              生成适合微信场景的文案
            </ThemedText>
          </View>
        </ThemedView>

        {/* Input Form */}
        <ThemedView level="root" style={styles.form}>
          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            文案类型
          </ThemedText>
          <View style={styles.copyTypes}>
            {COPY_TYPES.map((type) => (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.copyTypeOption,
                  copyType === type.id && {
                    backgroundColor: theme.primary + '15',
                    borderColor: theme.primary,
                  },
                ]}
                onPress={() => {
                  setCopyType(type.id);
                  setCopy(null); // 切换类型时清除旧文案
                }}
              >
                <FontAwesome6
                  name={type.icon as any}
                  size={20}
                  color={copyType === type.id ? theme.primary : theme.textSecondary}
                />
                <View style={styles.copyTypeContent}>
                  <ThemedText
                    variant="body"
                    color={copyType === type.id ? theme.primary : theme.textPrimary}
                  >
                    {type.name}
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    {type.description}
                  </ThemedText>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            产品名称（可选）
          </ThemedText>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
            placeholder="例如：百万医疗险、重疾险等"
            placeholderTextColor={theme.textMuted}
            value={productName}
            onChangeText={setProductName}
          />

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            关键词（至少填一个）
          </ThemedText>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
            placeholder="例如：健康保障、高性价比、理赔快速等"
            placeholderTextColor={theme.textMuted}
            value={keywords}
            onChangeText={setKeywords}
            multiline
            numberOfLines={3}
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
              本月剩余：{limits.wechat.limit === 999999 ? '无限制' : `${limits.wechat.limit - limits.wechat.used} 次`} / {limits.wechat.limit === 999999 ? '无限制' : `${limits.wechat.limit} 次`}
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
              {/* Type Badge */}
              <View style={styles.typeBadge}>
                <FontAwesome6 name={getCopyTypeIcon(copyType) as any} size={14} color={theme.primary} />
                <ThemedText variant="caption" color={theme.primary} style={{ marginLeft: 4 }}>
                  {getCopyTypeName(copyType)}
                </ThemedText>
              </View>

              {/* Title */}
              {copy.title && (
                <ThemedText variant="h4" color={theme.textPrimary} style={styles.copyTitle}>
                  {copy.title}
                </ThemedText>
              )}

              {/* Opening */}
              {copy.opening && (
                <View style={styles.section}>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    开场白
                  </ThemedText>
                  <ThemedText variant="body" color={theme.textSecondary} style={styles.sectionContent}>
                    {copy.opening}
                  </ThemedText>
                </View>
              )}

              {/* Main Content */}
              {copy.content && (
                <View style={styles.section}>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    正文
                  </ThemedText>
                  <ThemedText variant="body" color={theme.textSecondary} style={styles.sectionContent}>
                    {copy.content}
                  </ThemedText>
                </View>
              )}

              {/* Highlights */}
              {copy.highlights && copy.highlights.length > 0 && (
                <View style={styles.section}>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    核心亮点
                  </ThemedText>
                  <View style={styles.highlights}>
                    {copy.highlights.map((highlight: string, index: number) => (
                      <View key={index} style={styles.highlightItem}>
                        <FontAwesome6 name="check" size={12} color={theme.primary} />
                        <ThemedText variant="body" color={theme.textSecondary} style={{ marginLeft: 8 }}>
                          {highlight}
                        </ThemedText>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Call to Action */}
              {copy.callToAction && (
                <View style={styles.callToAction}>
                  <FontAwesome6 name="hand-pointer" size={16} color={theme.primary} />
                  <ThemedText variant="body" color={theme.primary} style={{ marginLeft: 8 }}>
                    {copy.callToAction}
                  </ThemedText>
                </View>
              )}

              {/* Tips */}
              {copy.tips && (
                <View style={styles.tipsSection}>
                  <FontAwesome6 name="lightbulb" size={14} color={theme.primary} />
                  <ThemedText variant="caption" color={theme.textMuted} style={{ marginLeft: 8 }}>
                    💡 {copy.tips}
                  </ThemedText>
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
