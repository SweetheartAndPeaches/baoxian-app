import { Router } from 'express';
import { VideoGenerationClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { getSupabaseClient } from '../storage/database/supabase-client';

const router = Router();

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

// AI生成数字人视频
router.post('/avatar-video', async (req, res) => {
  try {
    const { userId, avatarStyle, avatarDescription, dialogue, duration } = req.body;

    if (!userId || !dialogue) {
      return res.status(400).json({ error: 'userId和dialogue不能为空' });
    }

    if (!avatarStyle || !['professional', 'friendly', 'dynamic'].includes(avatarStyle)) {
      return res.status(400).json({ error: 'avatarStyle参数无效' });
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

    // 构建提示词
    const prompt = getAvatarPrompt(avatarStyle, avatarDescription || '', dialogue);

    // 调用视频生成SDK
    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const videoClient = new VideoGenerationClient(config, customHeaders);

    const content = [
      {
        type: 'text' as const,
        text: prompt,
      },
    ];

    // 验证时长范围
    const validDuration = Math.max(4, Math.min(12, duration || 5));

    const response = await videoClient.videoGeneration(content, {
      model: 'doubao-seedance-1-5-pro-251215',
      duration: validDuration,
      ratio: '16:9',
      resolution: '720p',
      generateAudio: true,
      watermark: false, // 付费用户可以去掉水印
      maxWaitTime: 600, // 10分钟超时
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
      prompt: `${avatarStyle}:${dialogue}`,
      result_data: {
        avatarStyle,
        avatarDescription,
        dialogue,
        videoUrl: response.videoUrl,
        duration: validDuration,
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
