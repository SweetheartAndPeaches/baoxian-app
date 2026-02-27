import { Router } from 'express';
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

export default router;
