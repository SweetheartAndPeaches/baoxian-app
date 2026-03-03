import React, { useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, Text, Linking } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { createStyles } from './GuideStyles';

export default function GuideScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const guideSections = [
    {
      title: '快速开始',
      icon: 'rocket',
      items: [
        {
          subtitle: '1. 选择创作类型',
          description: '在首页选择您需要创作的内容类型：短视频脚本、海报文案、小红书文案或微信文案。',
        },
        {
          subtitle: '2. 填创作参数',
          description: '根据选择的类型，填写相应的创作参数，如产品信息、目标受众、风格偏好等。',
        },
        {
          subtitle: '3. 一键生成',
          description: '点击"开始生成"按钮，AI将根据您的需求自动生成专业的营销内容。',
        },
        {
          subtitle: '4. 编辑保存',
          description: '生成的内容可以进一步编辑，满意后保存到"我的收藏"或直接使用。',
        },
      ],
    },
    {
      title: '短视频脚本',
      icon: 'video',
      items: [
        {
          subtitle: '适用场景',
          description: '适用于抖音、快手等短视频平台的营销视频脚本创作。',
        },
        {
          subtitle: '参数说明',
          description: '• 主题：视频的核心话题\n• 时长：建议30-60秒\n• 风格：幽默/专业/情感等\n• 产品：推广的产品或服务',
        },
        {
          subtitle: '生成内容',
          description: '包括完整的脚本台词、拍摄建议、剪辑要点等。',
        },
      ],
    },
    {
      title: '海报文案',
      icon: 'image',
      items: [
        {
          subtitle: '适用场景',
          description: '适用于微信朋友圈、公众号、宣传海报等平面广告文案创作。',
        },
        {
          subtitle: '参数说明',
          description: '• 产品：推广的产品或服务\n• 目标：吸引关注/促进转化\n• 风格：简洁/华丽/情感等\n• 字数：文案长度限制',
        },
        {
          subtitle: '生成内容',
          description: '包括主标题、副标题、正文、行动号召等完整文案结构。',
        },
      ],
    },
    {
      title: '小红书文案',
      icon: 'hashtag',
      items: [
        {
          subtitle: '适用场景',
          description: '适用于小红书平台的种草笔记、测评分享、产品介绍等内容创作。',
        },
        {
          subtitle: '参数说明',
          description: '• 主题：笔记的核心话题\n• 产品：推荐的产品\n• 风格：干货/分享/测评\n• 标签：相关话题标签',
        },
        {
          subtitle: '生成内容',
          description: '包括吸引眼球的标题、生动的正文、精选的标签等。',
        },
      ],
    },
    {
      title: '微信文案',
      icon: 'comments',
      items: [
        {
          subtitle: '适用场景',
          description: '适用于微信公众号、朋友圈、客户沟通等文案创作。',
        },
        {
          subtitle: '参数说明',
          description: '• 场景：产品介绍/活动推广/客户关怀\n• 产品：相关的产品或服务\n• 语气：正式/亲切/幽默\n• 长度：文案长度',
        },
        {
          subtitle: '生成内容',
          description: '包括专业的开头、详细的产品介绍、有力的结尾等。',
        },
      ],
    },
    {
      title: '套餐说明',
      icon: 'crown',
      items: [
        {
          subtitle: '免费版',
          description: '每月有限次的免费生成次数，适合体验和轻度使用。',
        },
        {
          subtitle: '个人版（20元/月）',
          description: '每月100次生成次数，适合个人保险代理人的日常展业需求。',
        },
        {
          subtitle: '企业版（100元/月）',
          description: '每月不限次数生成，适合团队使用，高效批量创作。',
        },
      ],
    },
    {
      title: '常见问题',
      icon: 'circle-question',
      items: [
        {
          subtitle: '生成次数如何计算？',
          description: '每次成功生成内容都会消耗一次生成次数，生成失败或草稿不计入。',
        },
        {
          subtitle: '生成的内容可以商用吗？',
          description: '可以。您生成的所有素材均可用于商业用途。',
        },
        {
          subtitle: '如何升级套餐？',
          description: '进入"我的"页面，点击"升级套餐"按钮，选择适合您的套餐并完成支付即可。',
        },
        {
          subtitle: '如何查看历史记录？',
          description: '在"我的"页面点击"生成历史"，可以查看所有生成的内容记录。',
        },
      ],
    },
    {
      title: '联系支持',
      icon: 'headset',
      items: [
        {
          subtitle: '客服电话',
          description: '400-888-8888',
          action: () => Linking.openURL('tel:400-888-8888'),
        },
        {
          subtitle: '客服微信',
          description: 'ai-insurance',
        },
        {
          subtitle: '工作时间',
          description: '周一至周五 9:00-18:00',
        },
        {
          subtitle: '意见反馈',
          description: '如有任何建议或问题，请通过"帮助与反馈"页面提交意见反馈。',
        },
      ],
    },
  ];

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            使用指南
          </ThemedText>
          <ThemedText variant="body" color={theme.textMuted} style={styles.subtitle}>
            AI保险展业助手完整使用手册
          </ThemedText>
        </ThemedView>

        {guideSections.map((section, sectionIndex) => (
          <ThemedView key={sectionIndex} level="default" style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIcon, { backgroundColor: theme.primary + '15' }]}>
                <FontAwesome6 name={section.icon as any} size={20} color={theme.primary} />
              </View>
              <ThemedText variant="h4" color={theme.textPrimary}>
                {section.title}
              </ThemedText>
            </View>

            <View style={styles.sectionContent}>
              {section.items.map((item, itemIndex) => (
                <View key={itemIndex} style={styles.item}>
                  <ThemedText variant="smallMedium" color={theme.textPrimary} style={styles.itemTitle}>
                    {item.subtitle}
                  </ThemedText>
                  <Text style={[styles.itemDescription, { color: theme.textSecondary }]}>
                    {item.description}
                  </Text>
                  {item.action && (
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: theme.primary + '10' }]}
                      onPress={item.action}
                    >
                      <ThemedText variant="caption" color={theme.primary}>
                        点击拨打
                      </ThemedText>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </ThemedView>
        ))}

        <ThemedView level="root" style={styles.footer}>
          <ThemedText variant="caption" color={theme.textMuted}>
            版本 1.0.0
          </ThemedText>
        </ThemedView>
      </ScrollView>
    </Screen>
  );
}
