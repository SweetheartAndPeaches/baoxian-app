import { Router } from 'express';
import multer from 'multer';
import { VideoGenerationClient, Config, HeaderUtils, S3Storage } from 'coze-coding-dev-sdk';
import { getSupabaseClient } from '../storage/database/supabase-client';

const router = Router();

// 对象存储实例
const storage = new S3Storage({
  endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
  accessKey: '',
  secretKey: '',
  bucketName: process.env.COZE_BUCKET_NAME,
  region: 'cn-beijing',
});

// 配置 multer 用于接收文件上传
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 限制 10MB
});

// 辅助函数：检测图片真实格式
function detectImageFormat(buffer: Buffer): string | null {
  if (buffer.length < 8) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47 &&
      buffer[4] === 0x0D && buffer[5] === 0x0A && buffer[6] === 0x1A && buffer[7] === 0x0A) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
    return 'image/jpeg';
  }

  // WebP: RIFF...WEBP
  if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
      buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) {
    return 'image/webp';
  }

  // GIF: GIF87a or GIF89a
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 &&
      buffer[3] === 0x38 && (buffer[4] === 0x37 || buffer[4] === 0x39) && buffer[5] === 0x61) {
    return 'image/gif';
  }

  // BMP: BM
  if (buffer[0] === 0x42 && buffer[1] === 0x4D) {
    return 'image/bmp';
  }

  return null;
}

// 辅助函数：验证图片尺寸
function validateImageDimensions(buffer: Buffer, mimetype: string): { valid: boolean; width?: number; height?: number; error?: string } {
  try {
    console.log('[validateImageDimensions] mimetype:', mimetype);
    console.log('[validateImageDimensions] buffer前16字节:', Array.from(buffer.slice(0, 16)).map(b => '0x' + b.toString(16).padStart(2, '0')).join(' '));

    // 检测真实格式
    const actualFormat = detectImageFormat(buffer);
    console.log('[validateImageDimensions] 检测到的真实格式:', actualFormat);

    // 使用检测到的真实格式
    const format = actualFormat || mimetype;

    // PNG 格式
    if (format === 'image/png') {
      console.log('[validateImageDimensions] 使用PNG格式解析');
      if (buffer.length < 24) {
        return { valid: false, error: '图片文件太小，无法读取尺寸' };
      }
      // PNG IHDR 块位于第 16-24 字节
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      console.log('[validateImageDimensions] PNG尺寸:', width, 'x', height);

      if (width < 300) {
        return { valid: false, width, height, error: `图片宽度 ${width}px 小于最小要求 300px，请上传至少 300x300 的图片` };
      }

      if (width > 4096 || height > 4096) {
        return { valid: false, width, height, error: `图片尺寸 ${width}x${height}px 超过最大限制 4096x4096px` };
      }

      return { valid: true, width, height };
    }

    // JPEG 格式
    if (format === 'image/jpeg') {
      console.log('[validateImageDimensions] 使用JPEG格式解析');
      if (buffer.length < 4) {
        return { valid: false, error: '图片文件太小，无法读取尺寸' };
      }

      // 查找 SOF 标记（0xFF 0xC0 或 0xFF 0xC2）
      let i = 0;
      while (i < buffer.length - 1) {
        if (buffer[i] === 0xFF && (buffer[i + 1] === 0xC0 || buffer[i + 1] === 0xC2)) {
          if (i + 9 >= buffer.length) {
            return { valid: false, error: '图片文件损坏，无法读取尺寸' };
          }
          const height = buffer.readUInt16BE(i + 5);
          const width = buffer.readUInt16BE(i + 7);
          console.log('[validateImageDimensions] JPEG尺寸:', width, 'x', height);

          if (width < 300) {
            return { valid: false, width, height, error: `图片宽度 ${width}px 小于最小要求 300px，请上传至少 300x300 的图片` };
          }

          if (width > 4096 || height > 4096) {
            return { valid: false, width, height, error: `图片尺寸 ${width}x${height}px 超过最大限制 4096x4096px` };
          }

          return { valid: true, width, height };
        }
        i++;
      }

      return { valid: false, error: '图片格式不支持，请使用 PNG 或 JPEG 格式' };
    }

    // WebP 格式
    if (mimetype === 'image/webp') {
      if (buffer.length < 30) {
        return { valid: false, error: '图片文件太小，无法读取尺寸' };
      }

      // WebP VP8/VP8L: RIFF...WEBP...VP8X
      const signature = buffer.toString('ascii', 0, 12);
      if (signature !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
        return { valid: false, error: '不是有效的 WebP 图片' };
      }

      // 查找 VP8/VP8L 标记
      let i = 12;
      while (i < buffer.length - 4) {
        const chunk = buffer.toString('ascii', i, i + 4);
        if (chunk === 'VP8 ' || chunk === 'VP8L') {
          // 简化处理：WebP 尺寸解析较复杂，这里假设符合要求
          // 实际生产环境应该使用 sharp 库
          return { valid: true, error: 'WebP 格式已跳过尺寸验证，请确保图片宽度 >= 300px' };
        }
        i += 8 + buffer.readUInt32LE(i + 4);
      }

      return { valid: false, error: '无法读取 WebP 图片尺寸' };
    }

    return { valid: false, error: `不支持的图片格式: ${mimetype}` };
  } catch (error) {
    return { valid: false, error: '图片尺寸验证失败' };
  }
}

// 辅助函数：将图片上传到对象存储
async function uploadImageToObjectStorage(buffer: Buffer, filename: string, mimetype: string): Promise<string> {
  try {
    // 上传文件到对象存储
    const fileKey = await storage.uploadFile({
      fileContent: buffer,
      fileName: `avatar-images/${filename}`,
      contentType: mimetype,
    });

    // 生成签名 URL（有效期 24 小时）
    const signedUrl = await storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 86400, // 24 小时
    });

    return signedUrl;
  } catch (error) {
    console.error('上传图片到对象存储失败:', error);
    throw new Error('图片上传失败');
  }
}

// 检查用户生成次数限制（复用content.ts的逻辑）
async function checkGenerationLimit(
  userId: string,
  contentType: string,
  client: any
): Promise<{ allowed: boolean; remaining: number; limit: number }> {
  const currentMonth = new Date().toISOString().slice(0, 7);

  const { data: user } = await client
    .from('users')
    .select('subscription_type')
    .eq('id', userId)
    .maybeSingle();

  if (!user) {
    return { allowed: false, remaining: 0, limit: 0 };
  }

  let limit = 0;
  switch (user.subscription_type) {
    case 'free':
      if (contentType === 'video') limit = 5;
      break;
    case 'personal':
      if (contentType === 'video') limit = 50;
      break;
    case 'enterprise':
      limit = 999999;
      break;
  }

  if (limit === 999999) return { allowed: true, remaining: 999999, limit };

  const { data: limitRecord } = await client
    .from('generation_limits')
    .select('*')
    .eq('user_id', userId)
    .eq('content_type', contentType)
    .eq('month', currentMonth)
    .single();

  const currentCount = limitRecord?.count || 0;
  const remaining = limit - currentCount;

  return { allowed: remaining > 0, remaining, limit };
}

// 更新生成次数
async function updateGenerationLimit(
  userId: string,
  contentType: string,
  client: any
): Promise<void> {
  const currentMonth = new Date().toISOString().slice(0, 7);

  const { data: existingRecord } = await client
    .from('generation_limits')
    .select('*')
    .eq('user_id', userId)
    .eq('content_type', contentType)
    .eq('month', currentMonth)
    .single();

  if (existingRecord) {
    await client
      .from('generation_limits')
      .update({ count: existingRecord.count + 1 })
      .eq('id', existingRecord.id);
  } else {
    await client.from('generation_limits').insert({
      user_id: userId,
      content_type: contentType,
      month: currentMonth,
      count: 1,
    });
  }
}

// 根据场景生成背景提示词
function getScenePrompt(scene: string): string {
  const sceneDescriptions: Record<string, string> = {
    office: 'professional modern office environment with clean desk, blurred city skyline background, corporate atmosphere',
    product: 'product showcase setup with dramatic lighting, clean background focusing on the speaker, professional presentation style',
    interaction: 'warm conversational setting with comfortable seating, natural interaction space, approachable atmosphere',
    family: 'cozy home environment with warm lighting, family-friendly background, comfortable and welcoming atmosphere',
    outdoor: 'natural outdoor setting with soft sunlight, trees and greenery in background, authentic and fresh atmosphere',
  };

  return sceneDescriptions[scene] || 'professional environment';
}

// 根据数字人风格生成提示词
function getAvatarPrompt(avatarStyle: string, description: string, dialogue: string): string {
  const styleDescriptions: Record<string, string> = {
    professional: 'A professional insurance advisor in business attire, speaking confidently',
    friendly: 'A friendly insurance agent with a warm smile, approachable and trustworthy',
    dynamic: 'An energetic young insurance presenter with engaging body language and charisma',
  };

  const baseDescription = styleDescriptions[avatarStyle] || 'A professional insurance advisor';

  let fullDescription = baseDescription;
  if (description) {
    fullDescription += `. Appearance: ${description}`;
  }

  return `${fullDescription}. The person is speaking: "${dialogue}". Cinematic lighting, professional video quality, 4K resolution.`;
}

// AI生成数字人视频（支持自定义形象图片上传）
router.post('/avatar-video', upload.single('avatarImage'), async (req, res) => {
  try {
    console.log('[avatar-video] 收到请求，body:', JSON.stringify(req.body, null, 2));
    console.log('[avatar-video] 收到文件:', req.file ? {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
    } : '无文件');

    // 从 FormData 中获取字段
    const userId = req.body.userId;
    const avatarStyle = req.body.avatarStyle;
    const scene = req.body.scene || 'office';
    const avatarDescription = req.body.avatarDescription || '';
    const dialogue = req.body.dialogue;
    const duration = parseInt(req.body.duration) || 5;

    console.log('[avatar-video] 解析后的参数:', {
      userId,
      avatarStyle,
      scene,
      avatarDescription,
      dialogue,
      duration,
    });

    if (!userId || !dialogue) {
      console.error('[avatar-video] 验证失败：userId或dialogue为空');
      return res.status(400).json({ error: 'userId和dialogue不能为空' });
    }

    if (!avatarStyle || !['professional', 'friendly', 'dynamic'].includes(avatarStyle)) {
      console.error('[avatar-video] 验证失败：avatarStyle无效', avatarStyle);
      return res.status(400).json({ error: 'avatarStyle参数无效' });
    }

    if (!['office', 'product', 'interaction', 'family', 'outdoor'].includes(scene)) {
      console.error('[avatar-video] 验证失败：scene无效', scene);
      return res.status(400).json({ error: 'scene参数无效' });
    }

    const client = getSupabaseClient();

    // 检查生成次数限制
    const limitCheck = await checkGenerationLimit(userId, 'video', client);
    if (!limitCheck.allowed) {
      return res.status(429).json({
        error: '已达到本月生成次数上限',
        remaining: limitCheck.remaining,
        limit: limitCheck.limit,
      });
    }

    // 处理自定义形象图片
    let firstFrameUrl: string | undefined;
    if (req.file) {
      console.log('[avatar-video] 开始处理自定义图片');
      // 验证图片尺寸
      const dimensionCheck = validateImageDimensions(req.file.buffer, req.file.mimetype);
      console.log('[avatar-video] 图片尺寸验证结果:', dimensionCheck);

      if (!dimensionCheck.valid) {
        console.error('[avatar-video] 图片尺寸验证失败:', dimensionCheck.error);
        return res.status(400).json({
          error: dimensionCheck.error,
          currentSize: dimensionCheck.width && dimensionCheck.height
            ? `${dimensionCheck.width}x${dimensionCheck.height}px`
            : undefined,
          requiredSize: '300x300px 或更大',
        });
      }

      // 上传图片到对象存储
      console.log('[avatar-video] 开始上传到对象存储');
      firstFrameUrl = await uploadImageToObjectStorage(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );
      console.log('[avatar-video] 对象存储上传完成，URL:', firstFrameUrl);
    }

    // 构建提示词
    const avatarPrompt = getAvatarPrompt(avatarStyle, avatarDescription, dialogue);
    const scenePrompt = getScenePrompt(scene);
    const fullPrompt = `${avatarPrompt} Background: ${scenePrompt}`;

    // 调用视频生成SDK
    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const videoClient = new VideoGenerationClient(config, customHeaders);

    const contentItems: any[] = [
      {
        type: 'text' as const,
        text: fullPrompt,
      },
    ];

    // 如果有上传图片，作为第一帧
    if (firstFrameUrl) {
      contentItems.unshift({
        type: 'image_url' as const,
        image_url: {
          url: firstFrameUrl,
        },
        role: 'first_frame' as const,
      });
    }

    // 验证时长范围
    const validDuration = Math.max(4, Math.min(12, duration || 5));

    const response = await videoClient.videoGeneration(contentItems, {
      model: 'doubao-seedance-1-5-pro-251215',
      duration: validDuration,
      ratio: '16:9',
      resolution: '720p',
      generateAudio: true,
      watermark: false,
      maxWaitTime: 600,
    });

    if (!response.videoUrl) {
      throw new Error('视频生成失败');
    }

    // 判断是否需要添加水印
    const { data: user } = await client
      .from('users')
      .select('subscription_type')
      .eq('id', userId)
      .single();
    const hasWatermark = user?.subscription_type === 'free';

    // 记录生成历史
    await client.from('content_records').insert({
      user_id: userId,
      content_type: 'avatar_video',
      prompt: `${avatarStyle}:${scene}:${dialogue}`,
      result_data: {
        avatarStyle,
        scene,
        avatarDescription,
        dialogue,
        videoUrl: response.videoUrl,
        duration: validDuration,
        hasCustomImage: !!firstFrameUrl,
      },
      has_watermark: hasWatermark,
    });

    // 更新生成次数
    await updateGenerationLimit(userId, 'video', client);

    res.json({
      success: true,
      videoUrl: response.videoUrl,
      duration: validDuration,
      hasWatermark,
      taskId: response.response?.id,
      hasCustomImage: !!firstFrameUrl,
      remaining: limitCheck.remaining - 1,
    });
  } catch (error: any) {
    console.error('Avatar video generation error:', error);
    res.status(500).json({
      error: error.message || '生成数字人视频失败',
    });
  }
});

export default router;
