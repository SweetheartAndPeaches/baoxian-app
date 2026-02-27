import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';

const router = Router();

// 检查用户生成次数限制
async function checkGenerationLimit(
  userId: string,
  contentType: string,
  client: any
): Promise<{ allowed: boolean; remaining: number; limit: number }> {
  const currentMonth = new Date().toISOString().slice(0, 7);

  // 获取用户信息
  const { data: user, error: userError } = await client
    .from('users')
    .select('subscription_type')
    .eq('id', userId)
    .maybeSingle();

  if (userError) throw userError;

  if (!user) {
    return { allowed: false, remaining: 0, limit: 0 };
  }

  // 根据订阅类型确定限制
  let limit = 0;
  switch (user.subscription_type) {
    case 'free':
      if (contentType === 'video') limit = 5;
      else if (contentType === 'poster') limit = 10;
      else if (contentType === 'xiaohongshu') limit = 10;
      else if (contentType === 'wechat') limit = 10;
      break;
    case 'personal':
      if (contentType === 'video') limit = 50;
      else if (contentType === 'poster') limit = 100;
      else if (contentType === 'xiaohongshu') limit = 100;
      else if (contentType === 'wechat') limit = 100;
      break;
    case 'enterprise':
      limit = 999999; // 企业版无限制
      break;
  }

  if (limit === 999999) return { allowed: true, remaining: 999999, limit };

  // 获取当月生成次数
  const { data: limitRecord, error: limitError } = await client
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

// AI生成短视频脚本
router.post('/video-script', async (req, res) => {
  try {
    const { userId, topic, productLink } = req.body;

    if (!userId || !topic) {
      return res.status(400).json({ error: 'userId和topic不能为空' });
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

    // 调用LLM生成脚本
    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const llmClient = new LLMClient(config, customHeaders);

    const systemPrompt = `你是一个专业的保险短视频脚本创作专家。请根据用户输入的主题或产品链接，生成一个30-60秒的短视频脚本。

脚本结构要求：
1. 开头吸引（5-10秒）：用问题或痛点引起观众注意
2. 产品亮点（20-30秒）：介绍保险产品的核心优势和保障范围
3. 结尾引导（5-10秒）：明确的行动号召

输出格式（JSON）：
{
  "title": "视频标题",
  "duration": "60秒",
  "sections": [
    {
      "type": "opening",
      "text": "开头台词",
      "visual": "画面描述",
      "duration": 10
    },
    {
      "type": "product",
      "text": "产品介绍台词",
      "visual": "画面描述",
      "duration": 30
    },
    {
      "type": "closing",
      "text": "结尾台词",
      "visual": "画面描述",
      "duration": 10
    }
  ],
  "tags": ["标签1", "标签2"]
}

注意：
- 台词要口语化、有感染力
- 画面描述要具体，便于视频制作
- 突出保险产品的核心价值
- 符合短视频平台的传播特点`;

    const userPrompt = productLink
      ? `请根据产品链接"${productLink}"和主题"${topic}"生成短视频脚本。`
      : `请根据主题"${topic}"生成短视频脚本。`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userPrompt },
    ];

    const response = await llmClient.invoke(messages, {
      temperature: 0.7,
      model: 'doubao-seed-1-8-251228',
    });

    // 解析生成的脚本
    let scriptData;
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      scriptData = JSON.parse(jsonMatch ? jsonMatch[0] : response.content);
    } catch {
      scriptData = { raw: response.content };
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
      content_type: 'video',
      prompt: topic,
      result_data: scriptData,
      has_watermark: hasWatermark,
    });

    // 更新生成次数
    await updateGenerationLimit(userId, 'video', client);

    res.json({
      success: true,
      script: scriptData,
      hasWatermark,
      remaining: limitCheck.remaining - 1,
    });
  } catch (error: any) {
    console.error('Video script generation error:', error);
    res.status(500).json({ error: error.message || '生成脚本失败' });
  }
});

// AI生成小红书文案
router.post('/xiaohongshu-copy', async (req, res) => {
  try {
    const { userId, contentType, keywords } = req.body;

    if (!userId || !contentType || !keywords) {
      return res.status(400).json({ error: 'userId、contentType和keywords不能为空' });
    }

    const client = getSupabaseClient();

    // 检查生成次数限制
    const limitCheck = await checkGenerationLimit(userId, 'xiaohongshu', client);
    if (!limitCheck.allowed) {
      return res.status(429).json({
        error: '已达到本月生成次数上限',
        remaining: limitCheck.remaining,
        limit: limitCheck.limit,
      });
    }

    // 调用LLM生成文案
    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const llmClient = new LLMClient(config, customHeaders);

    const systemPrompt = `你是一个专业的小红书保险文案创作专家。请根据用户选择的内容类型和关键词，生成符合小红书风格的文案。

支持的内容类型：
- 产品种草：突出产品优势，引导购买
- 避坑指南：揭秘行业陷阱，提供专业建议
- 理赔故事：真实案例分享，建立信任
- 保险科普：用通俗语言解释保险知识

输出格式（JSON）：
{
  "title": "吸引人的标题（包含emoji）",
  "content": "正文内容（分段，带emoji，口语化）",
  "tags": ["#话题1", "#话题2", "#话题3"]
}

写作要求：
- 标题要吸睛，使用emoji
- 正文要有层次感，分段清晰
- 多用emoji和表情符号增加亲和力
- 语言口语化，接地气
- 适当使用小红书常用词汇和梗
- 内容要专业但不晦涩`;

    const userPrompt = `请生成一篇"${contentType}"类型的小红书文案，关键词：${keywords}`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userPrompt },
    ];

    const response = await llmClient.invoke(messages, {
      temperature: 0.8,
      model: 'doubao-seed-1-8-251228',
    });

    // 解析生成的文案
    let copyData;
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      copyData = JSON.parse(jsonMatch ? jsonMatch[0] : response.content);
    } catch {
      copyData = { raw: response.content };
    }

    // 记录生成历史
    await client.from('content_records').insert({
      user_id: userId,
      content_type: 'xiaohongshu',
      prompt: `${contentType}:${keywords}`,
      result_data: copyData,
      has_watermark: false,
    });

    // 更新生成次数
    await updateGenerationLimit(userId, 'xiaohongshu', client);

    res.json({
      success: true,
      copy: copyData,
      remaining: limitCheck.remaining - 1,
    });
  } catch (error: any) {
    console.error('Xiaohongshu copy generation error:', error);
    res.status(500).json({ error: error.message || '生成文案失败' });
  }
});

// AI生成海报文案
router.post('/poster-copy', async (req, res) => {
  try {
    const { userId, productName, theme, style } = req.body;

    if (!userId || !productName) {
      return res.status(400).json({ error: 'userId和productName不能为空' });
    }

    const client = getSupabaseClient();

    // 检查生成次数限制
    const limitCheck = await checkGenerationLimit(userId, 'poster', client);
    if (!limitCheck.allowed) {
      return res.status(429).json({
        error: '已达到本月生成次数上限',
        remaining: limitCheck.remaining,
        limit: limitCheck.limit,
      });
    }

    // 调用LLM生成文案
    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const llmClient = new LLMClient(config, customHeaders);

    const systemPrompt = `你是一个专业的保险海报文案创作专家。请根据产品名称和主题，生成海报文案。

文案风格：
- 温馨：柔和、温暖，适合家庭保障类产品
- 专业：严谨、权威，适合高端产品
- 紧迫感：强调时间窗口，适合限时活动

输出格式（JSON）：
{
  "title": "主标题（简短有力）",
  "subtitle": "副标题（补充说明）",
  "content": "正文（核心卖点，2-3点）",
  "callToAction": "行动号召（如：立即咨询）",
  "slogan": "口号（可选）"
}

写作要求：
- 标题要醒目，一眼抓住注意力
- 内容要简洁，突出核心卖点
- 语言要符合保险行业规范
- 避免夸大宣传，合规优先`;

    const userPrompt = style
      ? `请为产品"${productName}"生成海报文案，主题：${theme}，风格：${style}`
      : `请为产品"${productName}"生成海报文案，主题：${theme}`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userPrompt },
    ];

    const response = await llmClient.invoke(messages, {
      temperature: 0.7,
      model: 'doubao-seed-1-8-251228',
    });

    // 解析生成的文案
    let copyData;
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      copyData = JSON.parse(jsonMatch ? jsonMatch[0] : response.content);
    } catch {
      copyData = { raw: response.content };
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
      content_type: 'poster',
      prompt: `${productName}:${theme}`,
      result_data: copyData,
      has_watermark: hasWatermark,
    });

    // 更新生成次数
    await updateGenerationLimit(userId, 'poster', client);

    res.json({
      success: true,
      copy: copyData,
      hasWatermark,
      remaining: limitCheck.remaining - 1,
    });
  } catch (error: any) {
    console.error('Poster copy generation error:', error);
    res.status(500).json({ error: error.message || '生成文案失败' });
  }
});

// 获取生成历史
router.get('/:userId/history', async (req, res) => {
  try {
    const { userId } = req.params;
    const { contentType, limit = 20 } = req.query;
    const client = getSupabaseClient();

    let query = client
      .from('content_records')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(Number(limit));

    if (contentType) {
      query = query.eq('content_type', contentType);
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json({ records: data });
  } catch (error: any) {
    console.error('Get history error:', error);
    res.status(500).json({ error: error.message || '获取历史记录失败' });
  }
});

// AI生成微信文案
router.post('/wechat-copy', async (req, res) => {
  try {
    const { userId, copyType, productName, keywords } = req.body;

    if (!userId || !copyType || !keywords) {
      return res.status(400).json({ error: 'userId、copyType和keywords不能为空' });
    }

    const client = getSupabaseClient();

    // 检查生成次数限制（使用xiaohongshu的限制）
    const limitCheck = await checkGenerationLimit(userId, 'xiaohongshu', client);
    if (!limitCheck.allowed) {
      return res.status(429).json({
        error: '已达到本月生成次数上限',
        remaining: limitCheck.remaining,
        limit: limitCheck.limit,
      });
    }

    // 调用LLM生成文案
    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const llmClient = new LLMClient(config, customHeaders);

    // 根据文案类型定制提示词
    const getSystemPrompt = (type: string) => {
      const basePrompt = `你是一个专业的微信保险文案创作专家。请根据用户选择的内容类型、产品名称和关键词，生成适合微信场景的文案。`;

      if (type === 'moments') {
        return `${basePrompt}

朋友圈文案特点：
- 简短精炼，通常150-300字
- 适合配图发布
- 要有温度，体现专业性和亲和力
- 避免过度营销，更像是朋友分享

输出格式（JSON）：
{
  "title": "吸睛的标题（可选）",
  "opening": "开场白（1-2句，引起注意）",
  "content": "核心内容（100-200字，突出产品优势）",
  "highlights": ["亮点1", "亮点2", "亮点3"],
  "callToAction": "行动号召（如：有兴趣的私聊我）",
  "tips": "发布建议（如：建议配图：产品宣传图或生活照）"
}`;
      } else if (type === 'group') {
        return `${basePrompt}

群发文案特点：
- 更加简洁有力，100-200字
- 突出核心卖点和优惠
- 明确的行动号召
- 适合快速浏览

输出格式（JSON）：
{
  "title": "简短标题",
  "opening": "开场（一句话吸引注意）",
  "content": "核心卖点（2-3个要点）",
  "highlights": ["亮点1", "亮点2"],
  "callToAction": "行动号召（如：名额有限，先到先得）",
  "tips": "群发建议（如：避免在深夜群发）"
}`;
      } else if (type === 'article') {
        return `${basePrompt}

公众号文案特点：
- 专业详细，通常300-800字
- 结构清晰，有层次感
- 可以使用小标题分段
- 可以加入数据和案例支撑

输出格式（JSON）：
{
  "title": "专业标题（15-30字）",
  "opening": "引言（1-2段，引出话题）",
  "content": "正文内容（可包含2-3个小标题，每个小标题下100-200字）",
  "highlights": ["数据支持", "案例1", "案例2"],
  "callToAction": "行动号召（如：点击下方了解更多）",
  "tips": "排版建议（如：建议使用加粗突出重点）"
}`;
      }

      return basePrompt;
    };

    const systemPrompt = getSystemPrompt(copyType);
    const userPrompt = productName
      ? `请生成一条"${copyType}"类型的微信文案，产品：${productName}，关键词：${keywords}`
      : `请生成一条"${copyType}"类型的微信文案，关键词：${keywords}`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userPrompt },
    ];

    const response = await llmClient.invoke(messages, {
      temperature: 0.7,
      model: 'doubao-seed-1-8-251228',
    });

    // 解析生成的文案
    let copyData;
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      copyData = JSON.parse(jsonMatch ? jsonMatch[0] : response.content);
    } catch {
      copyData = { raw: response.content };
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
      content_type: 'wechat',
      prompt: `${copyType}:${productName || ''}:${keywords}`,
      result_data: copyData,
      has_watermark: hasWatermark,
    });

    // 更新生成次数
    await updateGenerationLimit(userId, 'xiaohongshu', client);

    res.json({
      success: true,
      copy: copyData,
      hasWatermark,
      remaining: limitCheck.remaining - 1,
    });
  } catch (error: any) {
    console.error('Wechat copy generation error:', error);
    res.status(500).json({ error: error.message || '生成文案失败' });
  }
});

export default router;
