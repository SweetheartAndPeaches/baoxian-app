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

// 辅助函数：将图片上传到对象存储
async function uploadImageToObjectStorage(buffer: Buffer, filename: string, mimetype: string): Promise<string> {
  try {
    // 上传文件到对象存储
    const fileKey = await storage.uploadFile({
      fileContent: buffer,
      fileName: `avatar-images/${filename}`,
      contentType: mimetype,
    });

    // 生成签名 URL（有效期 1 小时）
    const signedUrl = await storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 3600,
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
    // 从 FormData 中获取字段
    const userId = req.body.userId;
    const avatarStyle = req.body.avatarStyle;
    const scene = req.body.scene || 'office';
    const avatarDescription = req.body.avatarDescription || '';
    const dialogue = req.body.dialogue;
    const duration = parseInt(req.body.duration) || 5;

    if (!userId || !dialogue) {
      return res.status(400).json({ error: 'userId和dialogue不能为空' });
    }

    if (!avatarStyle || !['professional', 'friendly', 'dynamic'].includes(avatarStyle)) {
      return res.status(400).json({ error: 'avatarStyle参数无效' });
    }

    if (!['office', 'product', 'interaction', 'family', 'outdoor'].includes(scene)) {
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
      // 上传图片到对象存储
      firstFrameUrl = await uploadImageToObjectStorage(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );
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
