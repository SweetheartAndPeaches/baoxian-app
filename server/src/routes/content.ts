import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client';
import { LLMClient, Config, HeaderUtils, ImageGenerationClient } from 'coze-coding-dev-sdk';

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

    // 根据内容类型生成详细的系统提示词
    const getSystemPrompt = (type: string) => {
      const basePrompt = `你是一个专业的小红书保险文案创作专家。请根据用户选择的内容类型和关键词，生成符合小红书风格的文案。`;

      if (type === '产品种草' || type === 'product') {
        return `${basePrompt}

当前类型：产品种草
写作目标：突出产品优势，引导用户产生购买或咨询欲望
写作要点：
- 用故事化或场景化的方式引出产品
- 列举3-5个核心卖点，用具体数据或案例支撑
- 强调产品的独特性和性价比
- 文案要充满热情和感染力
- 结尾要有明确的行动号召

输出格式（JSON）：
{
  "title": "吸引人的标题（包含emoji，例如：✨发现宝藏保险啦🔥）",
  "content": "正文内容（分段清晰，每段用emoji开头，口语化，接地气）",
  "tags": ["#保险推荐", "#高性价比", "#产品种草"]
}`;
      } else if (type === '避坑指南' || type === 'guide') {
        return `${basePrompt}

当前类型：避坑指南
写作目标：揭秘保险行业常见陷阱，帮助用户避坑
写作要点：
- 用警示性的标题引起注意
- 列举3-5个常见误区或陷阱
- 每个误区都要有具体的案例或情景说明
- 提供专业的解决方案或避坑建议
- 语气要专业且权威，但要通俗易懂
- 可以使用"避坑"、"警惕"等词汇增加紧迫感

输出格式（JSON）：
{
  "title": "警示性标题（包含emoji，例如：⚠️保险避坑指南！这5个坑千万别踩💥）",
  "content": "正文内容（列出陷阱，每项用emoji标注，配案例说明，给出解决方案）",
  "tags": ["#保险避坑", "#购买须知", "#避坑指南"]
}`;
      } else if (type === '理赔故事' || type === 'story') {
        return `${basePrompt}

当前类型：理赔故事
写作目标：通过真实案例分享，建立信任，展示保险价值
写作要点：
- 用第一人称讲述真实理赔经历
- 描述遇到困难时的无助和焦虑
- 详细描述理赔过程和结果
- 强调保险的重要性和理赔公司的服务
- 语气要真诚、感人
- 可以使用对比手法（有保险vs没保险）

输出格式（JSON）：
{
  "title": "感人标题（包含emoji，例如：😭一份保险救了我的家...真实理赔故事分享）",
  "content": "正文内容（用故事化叙述，情感真挚，突出保险的保障作用）",
  "tags": ["#理赔故事", "#真实案例", "#保险的意义"]
}`;
      } else if (type === '保险科普' || type === 'knowledge') {
        return `${basePrompt}

当前类型：保险科普
写作目标：用通俗语言解释保险知识，帮助用户理解
写作要点：
- 用问答或比喻的方式解释专业概念
- 将复杂的保险术语简单化
- 配合实际场景说明保险的作用
- 列举3-5个核心知识点
- 语气要轻松、专业、有耐心
- 可以用"小白必看"、"科普"等词汇

输出格式（JSON）：
{
  "title": "科普标题（包含emoji，例如：📚保险小白必看！5分钟读懂重疾险💡）",
  "content": "正文内容（用问答或对比方式，解释概念，配案例说明）",
  "tags": ["#保险科普", "#小白必看", "#保险知识"]
}`;
      }

      return basePrompt;
    };

    const systemPrompt = getSystemPrompt(contentType);

    const userPrompt = `请生成一篇小红书文案，关键词：${keywords}`;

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
    const { userId, productName, theme, style, length = 'medium' } = req.body;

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

    // 根据字数长度生成不同的提示词
    const getLengthPrompt = (len: string) => {
      switch (len) {
        case 'short':
          return '50-80字，非常简洁，只保留核心卖点';
        case 'long':
          return '200-300字，详细介绍产品优势、保障内容、适用人群';
        default:
          return '100-150字，内容适中，突出重点';
      }
    };

    const lengthPrompt = getLengthPrompt(length);

    const systemPrompt = `你是一个专业的保险海报文案创作专家。请根据产品名称和主题，生成海报文案。

文案风格：
- 温馨：柔和、温暖，适合家庭保障类产品
- 专业：严谨、权威，适合高端产品
- 紧迫感：强调时间窗口，适合限时活动

输出格式（JSON）：
{
  "title": "主标题（简短有力，8-12字）",
  "subtitle": "副标题（补充说明，10-20字）",
  "content": "正文（核心卖点，${lengthPrompt}）",
  "callToAction": "行动号召（如：立即咨询，4-8字）",
  "slogan": "口号（可选，8-12字）"
}

写作要求：
- 标题要醒目，一眼抓住注意力
- 内容要简洁，突出核心卖点
- 语言要符合保险行业规范
- 避免夸大宣传，合规优先`;

    const userPrompt = style
      ? `请为产品"${productName}"生成海报文案，主题：${theme}，风格：${style}，长度要求：${lengthPrompt}`
      : `请为产品"${productName}"生成海报文案，主题：${theme}，长度要求：${lengthPrompt}`;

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

    // 生成海报背景图
    let backgroundImageUrl = '';
    try {
      const imageClient = new ImageGenerationClient(config, customHeaders);

      // 根据风格生成不同的背景提示词
      const getBackgroundPrompt = (posterStyle: string, product: string) => {
        const styleMap: Record<string, string> = {
          warm: `温馨的保险海报背景，${product}，家庭保障主题，暖色调，柔和的光线，温馨的家庭场景，专业保险插画风格，高质量，1080x1920竖版`,
          professional: `专业的保险海报背景，${product}，商务风格，深色调，简洁大气，现代化设计，专业金融插画，高质量，1080x1920竖版`,
          urgent: `紧迫感的保险海报背景，${product}，限时活动主题，醒目的色彩，动态感强，吸引注意力，营销风格，高质量，1080x1920竖版`,
        };
        return styleMap[posterStyle] || `专业的保险海报背景，${product}，简洁大气，现代设计风格，高质量，1080x1920竖版`;
      };

      const backgroundPrompt = getBackgroundPrompt(style || 'warm', productName);

      // 生成图片
      const imageResponse = await imageClient.generate({
        prompt: backgroundPrompt,
        size: '1080x1920', // 9:16 竖版海报比例
        responseFormat: 'url',
      });

      const helper = imageClient.getResponseHelper(imageResponse);
      if (helper.success && helper.imageUrls.length > 0) {
        backgroundImageUrl = helper.imageUrls[0];
      }
    } catch (imageError) {
      console.error('Background image generation error:', imageError);
      // 图片生成失败不影响文案返回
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
      prompt: `${productName}:${theme}:${style}:${length}`,
      result_data: {
        ...copyData,
        backgroundImageUrl,
      },
      has_watermark: hasWatermark,
    });

    // 更新生成次数
    await updateGenerationLimit(userId, 'poster', client);

    res.json({
      success: true,
      copy: {
        ...copyData,
        backgroundImageUrl,
      },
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

    // 格式化数据，便于前端使用
    const formattedRecords = data.map(record => {
      // 根据content_type生成显示名称和图标
      let typeInfo = { name: '未知', icon: 'file' };
      switch (record.content_type) {
        case 'video':
        case 'avatar_video':
          typeInfo = { name: '短视频脚本', icon: 'video' };
          break;
        case 'poster':
          typeInfo = { name: '海报文案', icon: 'image' };
          break;
        case 'xiaohongshu':
          typeInfo = { name: '小红书文案', icon: 'hashtag' };
          break;
        case 'wechat':
          typeInfo = { name: '微信文案', icon: 'comments' };
          break;
      }

      // 提取标题和内容
      let title = '生成内容';
      let content = '';

      if (record.result_data) {
        const data = record.result_data as any;
        // 对于数字人视频，提取对话内容作为标题
        if (record.content_type === 'avatar_video' && data.dialogue) {
          title = data.dialogue.substring(0, 30) + (data.dialogue.length > 30 ? '...' : '');
        } else {
          title = data.title || data.script?.title || record.prompt.substring(0, 20) || '生成内容';
        }
        content = data.content || data.script?.sections || '';
      }

      return {
        id: record.id,
        ...typeInfo,
        title,
        content: typeof content === 'string' ? content : JSON.stringify(content),
        createdAt: record.created_at,
        hasWatermark: record.has_watermark,
        prompt: record.prompt,
        resultData: record.result_data,
      };
    });

    res.json({ records: formattedRecords });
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
