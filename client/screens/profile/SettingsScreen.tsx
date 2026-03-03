import React, { useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Switch } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { createStyles } from './SettingsStyles';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeRouter } from '@/hooks/useSafeRouter';

export default function SettingsScreen() {
  const { theme, isDark, toggleTheme } = useTheme();
  const router = useSafeRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [notifications, setNotifications] = React.useState(true);
  const darkMode = isDark;

  const handleClearCache = async () => {
    Alert.alert('清除缓存', '确定要清除所有缓存数据吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '确定',
        onPress: async () => {
          try {
            // 清除文件系统缓存
            const cacheDirectory = (FileSystem as any).cacheDirectory;
            if (cacheDirectory) {
              await (FileSystem as any).deleteAsync(cacheDirectory, { idempotent: true });
            }

            // 清除图片缓存
            await (FileSystem as any).clearCacheAsync();

            Alert.alert('成功', '缓存已清除');
          } catch (error) {
            console.error('Failed to clear cache:', error);
            Alert.alert('错误', '清除缓存失败，请重试');
          }
        },
      },
    ]);
  };

  const handleLogout = async () => {
    Alert.alert('退出登录', '确定要退出登录吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '确定',
        onPress: async () => {
          try {
            // 清除所有本地存储
            await AsyncStorage.clear();

            // 清除文件系统缓存
            const cacheDirectory = (FileSystem as any).cacheDirectory;
            if (cacheDirectory) {
              await (FileSystem as any).deleteAsync(cacheDirectory, { idempotent: true });
            }

            Alert.alert('已退出', '您已成功退出登录');

            // 跳转到首页
            router.navigate('/');
          } catch (error) {
            console.error('Failed to logout:', error);
            Alert.alert('错误', '退出登录失败，请重试');
          }
        },
      },
    ]);
  };

  type SwitchItem = {
    icon: string;
    label: string;
    type: 'switch';
    value: boolean;
    onValueChange: (value: boolean) => void;
  };

  type ArrowItem = {
    icon: string;
    label: string;
    type: 'arrow';
    onPress: () => void;
  };

  type SettingItem = SwitchItem | ArrowItem;

  const settings: {
    title: string;
    items: SettingItem[];
  }[] = [
    {
      title: '通知设置',
      items: [
        {
          icon: 'bell',
          label: '推送通知',
          type: 'switch',
          value: notifications,
          onValueChange: setNotifications,
        },
        {
          icon: 'envelope',
          label: '邮件通知',
          type: 'switch',
          value: true,
          onValueChange: (value: boolean) => {
            Alert.alert('提示', '邮件通知功能暂未开放');
          },
        },
      ],
    },
    {
      title: '外观设置',
      items: [
        {
          icon: 'moon',
          label: '深色模式',
          type: 'switch',
          value: darkMode,
          onValueChange: toggleTheme,
        },
      ],
    },
    {
      title: '账号安全',
      items: [
        {
          icon: 'lock',
          label: '修改密码',
          type: 'arrow',
          onPress: () => {
            Alert.alert('提示', '修改密码功能暂未开放');
          },
        },
        {
          icon: 'shield-halved',
          label: '隐私设置',
          type: 'arrow',
          onPress: () => {
            Alert.alert('提示', '隐私设置功能暂未开放');
          },
        },
      ],
    },
    {
      title: '其他',
      items: [
        {
          icon: 'trash-can',
          label: '清除缓存',
          type: 'arrow',
          onPress: handleClearCache,
        },
        {
          icon: 'info-circle',
          label: '关于我们',
          type: 'arrow',
          onPress: () => {
            Alert.alert('关于我们', 'AI保险展业助手 v1.0.0\n\n帮助保险代理人高效生成营销内容');
          },
        },
      ],
    },
  ];

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            设置
          </ThemedText>
        </ThemedView>

        {settings.map((section, sectionIndex) => (
          <ThemedView key={sectionIndex} level="default" style={styles.section}>
            <ThemedText variant="caption" color={theme.textMuted} style={styles.sectionTitle}>
              {section.title}
            </ThemedText>
            {section.items.map((item, itemIndex) => {
              const isSwitchItem = item.type === 'switch';
              const isArrowItem = item.type === 'arrow';

              return (
                <TouchableOpacity
                  key={itemIndex}
                  style={styles.item}
                  onPress={isArrowItem ? (item as ArrowItem).onPress : undefined}
                  activeOpacity={isArrowItem ? 0.6 : 1}
                >
                  <View style={styles.itemLeft}>
                    <View style={[styles.iconContainer, { backgroundColor: theme.backgroundTertiary }]}>
                      <FontAwesome6 name={item.icon as any} size={18} color={theme.textPrimary} />
                    </View>
                    <ThemedText variant="body" color={theme.textPrimary}>
                      {item.label}
                    </ThemedText>
                  </View>

                  {isSwitchItem && (
                    <Switch
                      value={(item as SwitchItem).value}
                      onValueChange={(item as SwitchItem).onValueChange}
                      trackColor={{ false: theme.border, true: theme.primary }}
                      thumbColor={(item as SwitchItem).value ? '#FFFFFF' : theme.textMuted}
                    />
                  )}

                  {isArrowItem && (
                    <FontAwesome6 name="chevron-right" size={14} color={theme.textMuted} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ThemedView>
        ))}

        <TouchableOpacity style={[styles.logoutButton, { backgroundColor: theme.backgroundTertiary }]} onPress={handleLogout}>
          <ThemedText variant="body" color={theme.error}>
            退出登录
          </ThemedText>
        </TouchableOpacity>

        <ThemedText variant="caption" color={theme.textMuted} style={styles.version}>
          AI保险展业助手 v1.0.0
        </ThemedText>
      </ScrollView>
    </Screen>
  );
}
