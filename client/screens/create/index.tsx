import React from 'react';
import { View, ScrollView } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { createStyles } from './styles';

export default function CreateScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();

  const createOptions = [
    {
      id: 'video-script',
      title: '短视频脚本',
      description: 'AI生成30-60秒专业脚本，包含开头、产品亮点、结尾引导',
      icon: 'video',
      color: '#4F46E5',
      route: '/create/video-script',
      features: ['智能脚本生成', '结构化输出', '支持多种产品'],
    },
    {
      id: 'poster-copy',
      title: '海报文案',
      description: '一键生成海报标题、副标题、正文和行动号召',
      icon: 'image',
      color: '#F59E0B',
      route: '/create/poster-copy',
      features: ['多风格选择', '智能排版', '合规检测'],
    },
    {
      id: 'xiaohongshu',
      title: '小红书文案',
      description: '生成种草、避坑、理赔故事等符合平台风格的文案',
      icon: 'hashtag',
      color: '#EC4899',
      route: '/create/xiaohongshu',
      features: ['平台风格', 'emoji优化', '话题标签'],
    },
    {
      id: 'wechat-copy',
      title: '微信文案',
      description: '生成适合朋友圈、群发、公众号的专业文案',
      icon: 'comments',
      color: '#07C160',
      route: '/create/avatar-video',
      features: ['多场景适配', '专业规范', '转化导向'],
    },
    {
      id: 'avatar-video',
      title: '数字人视频',
      description: 'AI生成专业数字人视频，支持自定义形象和台词',
      icon: 'star',
      color: '#8B5CF6',
      route: '/create/avatar-video',
      features: ['数字人形象', '智能配音', '高清输出'],
    },
  ];

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            AI内容创作
          </ThemedText>
          <ThemedText variant="body" color={theme.textSecondary}>
            选择内容类型开始创作
          </ThemedText>
        </ThemedView>

        {/* Create Options */}
        <View style={styles.optionsList}>
          {createOptions.map((option) => (
            <TouchableOpacity
              key={option.id}
              style={[styles.optionCard, { borderColor: theme.borderLight }]}
              onPress={() => router.push(option.route)}
            >
              <View style={styles.optionHeader}>
                <View style={[styles.optionIcon, { backgroundColor: option.color + '15' }]}>
                  <FontAwesome6 name={option.icon as any} size={28} color={option.color} />
                </View>
                <View style={styles.optionInfo}>
                  <ThemedText variant="h4" color={theme.textPrimary}>
                    {option.title}
                  </ThemedText>
                  <ThemedText variant="caption" color={option.color}>
                    立即创建
                  </ThemedText>
                </View>
                <FontAwesome6 name="chevron-right" size={20} color={theme.textMuted} />
              </View>

              <ThemedText variant="body" color={theme.textSecondary} style={styles.optionDesc}>
                {option.description}
              </ThemedText>

              <View style={styles.features}>
                {option.features.map((feature, index) => (
                  <View key={index} style={[styles.featureTag, { backgroundColor: theme.backgroundTertiary }]}>
                    <FontAwesome6 name="check" size={12} color={theme.primary} />
                    <ThemedText variant="caption" color={theme.textSecondary} style={{ marginLeft: 4 }}>
                      {feature}
                    </ThemedText>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

import { useMemo } from 'react';
import { TouchableOpacity } from 'react-native';
