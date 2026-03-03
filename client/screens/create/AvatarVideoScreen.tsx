import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, ScrollView, TextInput, TouchableOpacity, Alert, Image, Platform, Dimensions, Modal } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { FontAwesome6 } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { Video, ResizeMode } from 'expo-av';
import CustomAlert from '@/components/CustomAlert';
import { createStyles } from './AvatarVideoStyles';
import { Spacing } from '@/constants/theme';
import { createFormDataFile } from '@/utils';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || '';

const AVATAR_STYLES = [
  {
    id: 'professional',
    name: '专业顾问',
    description: '商务正装，专业形象',
    icon: 'user-tie',
  },
  {
    id: 'friendly',
    name: '亲切顾问',
    description: '休闲装扮，亲和力强',
    icon: 'face-smile',
  },
  {
    id: 'dynamic',
    name: '活力主播',
    description: '年轻时尚，充满活力',
    icon: 'star',
  },
];

const SCENE_OPTIONS = [
  { id: 'office', name: '办公室', description: '专业商务场景，适合正式介绍', icon: 'building' },
  { id: 'product', name: '产品展示', description: '产品特写，突出产品特点', icon: 'box-open' },
  { id: 'interaction', name: '客户互动', description: '与客户交流，亲切互动', icon: 'comments' },
  { id: 'family', name: '家庭场景', description: '温馨家庭，情感化表达', icon: 'house-chimney' },
  { id: 'outdoor', name: '户外场景', description: '自然光线，真实感强', icon: 'tree' },
];

export default function AvatarVideoScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useSafeRouter();
  const [avatarStyle, setAvatarStyle] = useState('professional');
  const [scene, setScene] = useState('office');
  const [avatarDescription, setAvatarDescription] = useState('');
  const [dialogue, setDialogue] = useState('');
  const [duration, setDuration] = useState('5');
  const [loading, setLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  // 添加videoUrl状态变化的日志
  useEffect(() => {
    console.log('videoUrl状态变化:', videoUrl);
  }, [videoUrl]);

  const [customAvatarImage, setCustomAvatarImage] = useState<string | null>(null);
  const [limits, setLimits] = useState<{ video: { used: number; limit: number } }>({ video: { used: 0, limit: 0 } });
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{ title: string; message: string; buttons?: any[] }>({ title: '', message: '' });

  // 错误提示 Modal 状态
  const [errorModal, setErrorModal] = useState<{ visible: boolean; title: string; message: string }>({
    visible: false,
    title: '',
    message: '',
  });

  useEffect(() => {
    fetchLimits();
  }, []);

  const fetchLimits = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/users/demo-user-123/limits`);
      const data = await response.json();
      setLimits({
        video: { used: data.video?.used || 0, limit: data.video?.limit || 0 },
      });
    } catch (error) {
      console.error('Failed to fetch limits:', error);
    }
  }, [API_BASE_URL]);

  const showAlert = useCallback((title: string, message: string, buttons?: any[]) => {
    console.log('[showAlert] 调用 showAlert:', { title, message, buttons });
    setAlertConfig({ title, message, buttons });
    console.log('[showAlert] 设置 alertConfig 完成');
    setAlertVisible(true);
    console.log('[showAlert] 设置 alertVisible 为 true');
  }, []);

  // 检查图片是否符合要求
  const validateImageFile = useCallback(async (uri: string, asset?: any): Promise<{ valid: boolean; error?: string; dimensions?: { width: number; height: number } }> => {
    try {
      let dimensions: { width: number; height: number };

      // 优先使用 asset 中的尺寸信息（如果有）
      if (asset && asset.width && asset.height) {
        console.log('[验证图片] 使用 asset 中的尺寸:', asset.width, asset.height);
        dimensions = { width: asset.width, height: asset.height };
      } else {
        // 否则使用 Image.getSize 获取
        console.log('[验证图片] 调用 Image.getSize 获取尺寸...');
        dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
          Image.getSize(
            uri,
            (width, height) => {
              console.log('[验证图片] Image.getSize 成功:', width, height);
              resolve({ width, height });
            },
            (error) => {
              console.error('[验证图片] Image.getSize 失败:', error);
              reject(error);
            }
          );
        });
      }

      console.log('[验证图片] 最终图片尺寸:', dimensions);

      // 检查最小尺寸
      if (dimensions.width < 300 || dimensions.height < 300) {
        console.log('[验证图片] ❌ 尺寸太小');
        return {
          valid: false,
          dimensions,
          error: `图片尺寸太小！当前尺寸: ${dimensions.width}x${dimensions.height}px，要求: 宽度和高度都至少 300px。请选择尺寸更大的图片。`
        };
      }

      // 检查最大尺寸
      if (dimensions.width > 4096 || dimensions.height > 4096) {
        console.log('[验证图片] ❌ 尺寸太大');
        return {
          valid: false,
          dimensions,
          error: `图片尺寸太大！当前尺寸: ${dimensions.width}x${dimensions.height}px，要求: 宽度和高度都不超过 4096px。请压缩或裁剪图片后再试。`
        };
      }

      console.log('[验证图片] ✅ 验证通过');
      return { valid: true, dimensions };
    } catch (error) {
      console.error('[验证图片] ❌ 验证过程出错:', error);
      return {
        valid: false,
        error: `无法读取图片信息: ${error instanceof Error ? error.message : '未知错误'}。请确认图片格式正确，支持 JPG、PNG、WEBP 格式。`
      };
    }
  }, []);

  const handlePickImage = useCallback(async () => {
    console.log('[选择图片] 📱 开始选择图片...');

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showAlert('提示', '需要相册权限才能选择图片');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.8,
    });

    console.log('[选择图片] 选择结果:', result);

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const imageUri = asset.uri;
      console.log('[选择图片] 已选择图片:', imageUri);
      console.log('[选择图片] Asset 对象:', asset);

      // 立即验证图片
      console.log('[选择图片] 🔍 开始验证...');
      const validation = await validateImageFile(imageUri, asset);
      console.log('[选择图片] 验证结果:', validation);

      if (!validation.valid) {
        console.log('[选择图片] ❌ 验证失败，显示提示');
        console.log('[选择图片] 错误详情:', validation);
        const errorMessage = validation.error || '图片不符合要求，请选择尺寸在 300x300 到 4096x4096 之间的图片';
        console.log('[选择图片] 实际显示的错误消息:', errorMessage);

        // 使用 Modal 显示错误
        setErrorModal({
          visible: true,
          title: '⚠️ 图片不符合要求',
          message: errorMessage,
        });
        return;
      }

      console.log('[选择图片] ✅ 验证成功，设置图片');
      setCustomAvatarImage(imageUri);
      showAlert('✅ 成功', '图片上传成功，符合要求');
    }
  }, [showAlert, setErrorModal, setCustomAvatarImage]);

  const handleGenerate = useCallback(async () => {
    console.log('handleGenerate被调用，当前状态:', {
      dialogue,
      limits,
      loading,
      hasCustomImage: !!customAvatarImage,
    });

    if (!dialogue.trim()) {
      console.log('验证失败：台词为空');
      showAlert('提示', '请输入数字人台词');
      return;
    }

    // 检查生成次数限制
    console.log('检查生成次数限制:', limits.video);
    if (limits.video.limit === 0) {
      console.log('验证失败：未订阅');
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
      console.log('[限制检查] 准备调用 showAlert...');
      showAlert(
        '生成次数已达上限',
        `您本月已使用 ${limits.video.used}/${limits.video.limit} 次数字人视频生成额度。\n\n升级套餐即可解锁更多生成次数。`,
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
      console.log('[限制检查] showAlert 已调用');
      return;
    }

    console.log('验证通过，准备生成视频');

    setLoading(true);
    console.log('开始生成视频，参数:', {
      dialogue,
      avatarStyle,
      scene,
      hasCustomImage: !!customAvatarImage,
      duration,
      avatarDescription,
      API_BASE_URL,
    });

    try {
      const formData = new FormData();

      // 添加基本字段
      formData.append('userId', 'demo-user-123');
      formData.append('avatarStyle', avatarStyle);
      formData.append('scene', scene);
      formData.append('avatarDescription', avatarDescription);
      formData.append('dialogue', dialogue);
      formData.append('duration', duration);

      // 如果有自定义图片，上传图片
      if (customAvatarImage) {
        console.log('准备上传自定义图片:', customAvatarImage);
        const file = await createFormDataFile(customAvatarImage, 'avatar.jpg', 'image/jpeg');
        console.log('文件对象创建成功:', file);
        formData.append('avatarImage', file as any);
      }

      const apiUrl = `${API_BASE_URL}/api/v1/video/avatar-video`;
      console.log('发起API请求:', apiUrl);

      const response = await fetch(apiUrl, {
        method: 'POST',
        body: formData, // 不设置 Content-Type，让浏览器自动设置
      });

      console.log('收到API响应，状态码:', response.status, response.ok);

      // 检查HTTP状态码
      if (!response.ok) {
        let errorMessage = `请求失败，状态码: ${response.status}`;
        try {
          const errorData = await response.json();
          console.log('[生成请求] 错误数据:', errorData);
          errorMessage = errorData.error || errorMessage;
        } catch (e) {
          console.log('[生成请求] 解析错误失败:', e);
          // 如果无法解析JSON，使用默认错误信息
        }
        console.log('[生成请求] 显示错误提示:', errorMessage);
        showAlert('错误', errorMessage);
        setLoading(false);
        return;
      }

      const data = await response.json();
      console.log('API Response:', data); // 添加日志

      if (data.success) {
        console.log('设置videoUrl:', data.videoUrl); // 添加日志
        setVideoUrl(data.videoUrl);
        fetchLimits();
        showAlert('成功', '数字人视频生成完成');
      } else {
        console.error('API返回失败:', data.error); // 添加日志
        showAlert('错误', data.error || '生成失败');
      }
    } catch (error: any) {
      console.log('[生成请求] 网络错误:', error);
      console.error('生成视频时出错:', error);
      console.error('错误堆栈:', error.stack);
      console.error('错误信息:', error.message);
      showAlert('错误', error.message || '网络请求失败');
    } finally {
      console.log('设置loading为false');
      setLoading(false);
    }
  }, [showAlert, setErrorModal, setVideoUrl, setDialogue, setAvatarDescription, setAvatarStyle, setScene, setCustomAvatarImage, setLoading, fetchLimits, router, limits.video]);

  const handleDownload = useCallback(async () => {
    if (!videoUrl) {
      showAlert('提示', '没有可保存的视频');
      return;
    }

    try {
      console.log('开始下载视频:', videoUrl);

      if (Platform.OS === 'web') {
        // Web端：直接在新标签页打开
        window.open(videoUrl, '_blank');
        showAlert('提示', '视频将在新标签页打开，请右键选择"另存为"进行保存');
      } else {
        // 移动端：下载到本地然后分享
        showAlert('下载中', '正在下载视频，请稍候...');

        // 生成文件名
        const timestamp = Date.now();
        const filename = `avatar_video_${timestamp}.mp4`;

        // 下载文件到本地缓存目录
        const downloadResumable = (FileSystem as any).createDownloadResumable(
          videoUrl,
          `${(FileSystem as any).cacheDirectory}${filename}`
        );

        console.log('开始下载到:', `${(FileSystem as any).cacheDirectory}${filename}`);

        const result = await downloadResumable.downloadAsync();
        console.log('下载完成:', result);

        if (result && result.uri) {
          // 使用Sharing分享/保存文件
          console.log('准备分享文件:', result.uri);
          const isAvailable = await Sharing.isAvailableAsync();
          console.log('Sharing可用:', isAvailable);

          if (isAvailable) {
            await Sharing.shareAsync(result.uri, {
              mimeType: 'video/mp4',
              dialogTitle: '保存视频',
            });
          } else {
            showAlert('提示', '您的设备不支持保存功能');
          }
        } else {
          showAlert('错误', '下载失败');
        }
      }
    } catch (error: any) {
      console.error('下载视频出错:', error);
      Alert.alert('错误', `下载失败: ${error.message || '未知错误'}`);
    }
  }, [showAlert, videoUrl]);

  const getAvatarStyleName = useCallback((styleId: string) => {
    const style = AVATAR_STYLES.find(s => s.id === styleId);
    return style?.name || styleId;
  }, []);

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
              数字人视频
            </ThemedText>
            <ThemedText variant="caption" color={theme.textMuted}>
              AI生成专业保险数字人视频
            </ThemedText>
          </View>
        </ThemedView>

        {/* Input Form */}
        <ThemedView level="root" style={styles.form}>
          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            数字人风格
          </ThemedText>
          <View style={styles.styleOptions}>
            {AVATAR_STYLES.map((style) => (
              <TouchableOpacity
                key={style.id}
                style={[
                  styles.styleOption,
                  avatarStyle === style.id && styles.styleOptionSelected,
                  { borderColor: avatarStyle === style.id ? theme.primary : theme.border },
                ]}
                onPress={() => setAvatarStyle(style.id)}
              >
                <FontAwesome6
                  name={style.icon as any}
                  size={14}
                  color={avatarStyle === style.id ? theme.primary : theme.textSecondary}
                  style={{ marginRight: 4 }}
                />
                <ThemedText
                  variant="caption"
                  color={avatarStyle === style.id ? theme.primary : theme.textPrimary}
                  style={styles.styleOptionText}
                >
                  {style.name}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            视频场景
          </ThemedText>
          <View style={styles.styleOptions}>
            {SCENE_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.styleOption,
                  scene === option.id && styles.styleOptionSelected,
                  { borderColor: scene === option.id ? theme.primary : theme.border },
                ]}
                onPress={() => setScene(option.id)}
              >
                <FontAwesome6
                  name={option.icon as any}
                  size={14}
                  color={scene === option.id ? theme.primary : theme.textSecondary}
                  style={{ marginRight: 4 }}
                />
                <ThemedText
                  variant="caption"
                  color={scene === option.id ? theme.primary : theme.textPrimary}
                  style={styles.styleOptionText}
                >
                  {option.name}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            外貌描述（可选）
          </ThemedText>
          <TextInput
            style={[
              styles.input,
              { borderColor: theme.border, color: theme.textPrimary },
              styles.textArea,
            ]}
            placeholder="例如：女性，30岁左右，戴眼镜，短发，职业形象"
            placeholderTextColor={theme.textMuted}
            value={avatarDescription}
            onChangeText={setAvatarDescription}
            multiline
            numberOfLines={3}
          />

          {/* 自定义形象上传 */}
          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            自定义形象（可选）
          </ThemedText>

          {/* 图片要求说明 */}
          <ThemedView level="tertiary" style={styles.imageRequirements}>
            <View style={styles.requirementItem}>
              <FontAwesome6 name="circle-check" size={14} color={theme.success} />
              <ThemedText variant="caption" color={theme.textSecondary} style={{ marginLeft: Spacing.xs }}>
                最小尺寸: 300x300px
              </ThemedText>
            </View>
            <View style={styles.requirementItem}>
              <FontAwesome6 name="circle-check" size={14} color={theme.success} />
              <ThemedText variant="caption" color={theme.textSecondary} style={{ marginLeft: Spacing.xs }}>
                最大尺寸: 4096x4096px
              </ThemedText>
            </View>
            <View style={styles.requirementItem}>
              <FontAwesome6 name="circle-check" size={14} color={theme.success} />
              <ThemedText variant="caption" color={theme.textSecondary} style={{ marginLeft: Spacing.xs }}>
                支持格式: JPG、PNG、WEBP
              </ThemedText>
            </View>
          </ThemedView>

          <TouchableOpacity
            style={[styles.uploadButton, { borderColor: theme.border }]}
            onPress={handlePickImage}
          >
            {customAvatarImage ? (
              <Image source={{ uri: customAvatarImage }} style={styles.uploadedImage} />
            ) : (
              <View style={styles.uploadPlaceholder}>
                <FontAwesome6 name="cloud-arrow-up" size={32} color={theme.textMuted} />
                <ThemedText variant="caption" color={theme.textMuted} style={{ marginTop: Spacing.sm }}>
                  点击上传自定义形象图片
                </ThemedText>
              </View>
            )}
          </TouchableOpacity>
          {customAvatarImage && (
            <TouchableOpacity
              style={styles.removeImageButton}
              onPress={() => setCustomAvatarImage(null)}
            >
              <FontAwesome6 name="trash" size={14} color={theme.error} />
              <ThemedText variant="caption" color={theme.error} style={{ marginLeft: 4 }}>
                移除图片
              </ThemedText>
            </TouchableOpacity>
          )}

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            数字人台词（必填）
          </ThemedText>
          <TextInput
            style={[
              styles.input,
              { borderColor: theme.border, color: theme.textPrimary },
              styles.textArea,
            ]}
            placeholder="例如：大家好，我是专业的保险顾问小李，今天给大家介绍一款性价比极高的百万医疗险..."
            placeholderTextColor={theme.textMuted}
            value={dialogue}
            onChangeText={setDialogue}
            multiline
            numberOfLines={4}
          />

          <ThemedText variant="body" color={theme.textPrimary} style={styles.label}>
            视频时长（秒）
          </ThemedText>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.textPrimary }]}
            placeholder="5-12秒"
            placeholderTextColor={theme.textMuted}
            value={duration}
            onChangeText={setDuration}
            keyboardType="number-pad"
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
                生成数字人视频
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
        {videoUrl && (
          <ThemedView level="root" style={styles.result}>
            <ThemedText variant="h4" color={theme.textPrimary} style={styles.resultTitle}>
              生成的视频
            </ThemedText>

            <View style={styles.videoPlayer}>
              {videoUrl ? (
                <>
                  <Video
                    source={{ uri: videoUrl }}
                    style={styles.video}
                    useNativeControls
                    resizeMode={ResizeMode.CONTAIN}
                    shouldPlay={false}
                    onError={(error) => {
                      console.error('Video播放错误:', error);
                      Alert.alert('错误', '视频播放失败');
                    }}
                  />
                  <ThemedText variant="caption" color={theme.textMuted} style={{ marginTop: Spacing.sm, textAlign: 'center' }}>
                    {videoUrl}
                  </ThemedText>
                </>
              ) : (
                <View style={styles.placeholderContainer}>
                  <FontAwesome6 name="film" size={40} color={theme.textMuted} />
                  <ThemedText variant="caption" color={theme.textMuted} style={{ marginTop: Spacing.sm }}>
                    视频生成中...
                  </ThemedText>
                </View>
              )}
            </View>

            <View style={styles.videoActions}>
              <TouchableOpacity
                style={[styles.actionButton, styles.regenerateButton]}
                onPress={handleGenerate}
                disabled={loading}
              >
                <FontAwesome6
                  name="rotate"
                  size={16}
                  color={theme.primary}
                  style={styles.actionButtonIcon}
                />
                <ThemedText variant="caption" color={theme.primary}>
                  重新生成
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.downloadButton]}
                onPress={handleDownload}
              >
                <FontAwesome6
                  name="download"
                  size={16}
                  color={theme.success}
                  style={styles.actionButtonIcon}
                />
                <ThemedText variant="caption" color={theme.success}>
                  保存视频
                </ThemedText>
              </TouchableOpacity>
            </View>
          </ThemedView>
        )}
      </ScrollView>

      {/* 错误提示 Modal */}
      <Modal
        visible={errorModal.visible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setErrorModal({ ...errorModal, visible: false })}
      >
        <View style={styles.modalOverlay}>
          <ThemedView level="root" style={styles.errorModal}>
            <ThemedText variant="h4" color={theme.textPrimary} style={styles.errorModalTitle}>
              {errorModal.title}
            </ThemedText>
            <ThemedText variant="body" color={theme.textSecondary} style={styles.errorModalMessage}>
              {errorModal.message}
            </ThemedText>
            <View style={styles.errorModalButtons}>
              <TouchableOpacity
                style={[styles.errorModalButton, { backgroundColor: theme.primary }]}
                onPress={() => setErrorModal({ ...errorModal, visible: false })}
              >
                <ThemedText variant="body" color={theme.buttonPrimaryText}>
                  我知道了
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.errorModalButton, { backgroundColor: theme.backgroundTertiary }]}
                onPress={() => {
                  setErrorModal({ ...errorModal, visible: false });
                  handlePickImage();
                }}
              >
                <ThemedText variant="body" color={theme.textPrimary}>
                  重新选择
                </ThemedText>
              </TouchableOpacity>
            </View>
          </ThemedView>
        </View>
      </Modal>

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
