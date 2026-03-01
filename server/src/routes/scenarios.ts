import { Router } from 'express';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { getSupabaseClient } from '../storage/database/supabase-client';

const router = Router();

// 获取场景列表
router.get('/', async (req, res) => {
  try {
    const { category, userId } = req.query;
    const client = getSupabaseClient();

    let query = client
      .from('scenarios')
      .select('*')
      .order('sort_order', { ascending: true });

    if (category) {
      query = query.eq('category', category);
    }

    const { data: scenarios, error } = await query;

    if (error) throw error;

    // 如果提供了userId，检查用户订阅类型
    let filteredScenarios = scenarios;
    if (userId) {
      const { data: user } = await client
        .from('users')
        .select('subscription_type')
        .eq('id', userId)
        .single();

      // 免费版只能看前10个场景（根据实际需求调整）
      if (user?.subscription_type === 'free') {
        filteredScenarios = scenarios.filter(
          (s: any) => !s.is_premium
        ).slice(0, 10);
      }
    }

    res.json({ scenarios: filteredScenarios });
  } catch (error: any) {
    console.error('Get scenarios error:', error);
    res.status(500).json({ error: error.message || '获取场景列表失败' });
  }
});

// 获取场景详情
router.get('/:scenarioId', async (req, res) => {
  try {
    const { scenarioId } = req.params;
    const { userId } = req.query;
    const client = getSupabaseClient();

    const { data: scenario, error } = await client
      .from('scenarios')
      .select('*')
      .eq('id', scenarioId)
      .single();

    if (error) throw error;

    // 检查权限
    if (scenario.is_premium && userId) {
      const { data: user } = await client
        .from('users')
        .select('subscription_type')
        .eq('id', userId)
        .single();

      if (user?.subscription_type === 'free') {
        return res.status(403).json({ error: '需要升级到个人版或企业版才能查看此内容' });
      }
    }

    res.json({ scenario });
  } catch (error: any) {
    console.error('Get scenario error:', error);
    res.status(500).json({ error: error.message || '获取场景详情失败' });
  }
});

// 获取场景的案例
router.get('/:scenarioId/cases', async (req, res) => {
  try {
    const { scenarioId } = req.params;
    const { userId } = req.query;
    const client = getSupabaseClient();

    const { data: cases, error } = await client
      .from('scenario_cases')
      .select('*')
      .eq('scenario_id', scenarioId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // 检查权限
    let filteredCases = cases;
    if (userId) {
      const { data: user } = await client
        .from('users')
        .select('subscription_type')
        .eq('id', userId)
        .single();

      if (user?.subscription_type === 'free') {
        filteredCases = cases.filter((c: any) => !c.is_premium).slice(0, 5);
      }
    }

    res.json({ cases: filteredCases });
  } catch (error: any) {
    console.error('Get scenario cases error:', error);
    res.status(500).json({ error: error.message || '获取案例失败' });
  }
});

// AI场景分析
router.post('/analyze', async (req, res) => {
  try {
    const { userId, customerSituation, targetAudience, productFocus } = req.body;

    if (!customerSituation) {
      return res.status(400).json({ error: 'customerSituation不能为空' });
    }

    // 构建提示词
    const systemPrompt = `你是一位专业的保险销售话术顾问，拥有10年以上的保险销售培训经验。
你的任务是分析用户提供的客户场景，并提供专业、实用的销售话术建议。

请按照以下结构输出：
1. 【场景分析】：简要分析客户场景的特点、关键点
2. 【核心目标】：明确该场景下的销售目标
3. 【话术建议】：
   - 开场白（2-3句话，破冰开场）
   - 核心话术（3-5句话，突出关键点）
   - 异议处理（1-2个常见异议及应对）
4. 【注意事项】：提醒用户需要注意的关键点（2-3条）
5. 【成功要点】：总结成功的技巧（2-3条）

要求：
- 话术要口语化、自然、专业
- 针对性强，贴近实际销售场景
- 语言简洁明了，易于记忆和使用
- 符合保险行业规范和合规要求`;

    const userPrompt = `客户场景：${customerSituation}
${targetAudience ? `目标客户：${targetAudience}` : ''}
${productFocus ? `产品方向：${productFocus}` : ''}

请分析这个客户场景，并提供专业的话术建议。`;

    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const llmClient = new LLMClient(config, customHeaders);

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userPrompt },
    ];

    // 使用流式输出
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, no-transform, must-revalidate');
    res.setHeader('Connection', 'keep-alive');

    const stream = llmClient.stream(messages, {
      model: 'doubao-seed-2-0-pro-260215',
      temperature: 0.7,
    });

    for await (const chunk of stream) {
      if (chunk.content) {
        res.write(`data: ${chunk.content.toString()}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error: any) {
    console.error('AI scenario analysis error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: error.message || 'AI场景分析失败' });
    }
  }
});

export default router;
