import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client';

const router = Router();

// 获取模板列表
router.get('/', async (req, res) => {
  try {
    const { type, category, userId } = req.query;
    const client = getSupabaseClient();

    let query = client
      .from('templates')
      .select('*')
      .order('sort_order', { ascending: true });

    if (type) {
      query = query.eq('type', type);
    }

    if (category) {
      query = query.eq('category', category);
    }

    const { data: templates, error } = await query;

    if (error) throw error;

    // 如果提供了userId，检查用户订阅类型
    let filteredTemplates = templates;
    if (userId) {
      const { data: user } = await client
        .from('users')
        .select('subscription_type')
        .eq('id', userId)
        .single();

      // 免费版只能看基础模板（20个）
      if (user?.subscription_type === 'free') {
        filteredTemplates = templates.filter(
          (t: any) => !t.is_premium
        ).slice(0, 20);
      } else if (user?.subscription_type === 'personal') {
        // 个人版可以看到高级模板（100+）
        filteredTemplates = templates.filter(
          (t: any) => !t.is_premium || t.category === 'premium'
        ).slice(0, 100);
      }
    }

    res.json({ templates: filteredTemplates });
  } catch (error: any) {
    console.error('Get templates error:', error);
    res.status(500).json({ error: error.message || '获取模板列表失败' });
  }
});

// 获取模板详情
router.get('/:templateId', async (req, res) => {
  try {
    const { templateId } = req.params;
    const { userId } = req.query;
    const client = getSupabaseClient();

    const { data: template, error } = await client
      .from('templates')
      .select('*')
      .eq('id', templateId)
      .single();

    if (error) throw error;

    // 检查权限
    if (template.is_premium && userId) {
      const { data: user } = await client
        .from('users')
        .select('subscription_type')
        .eq('id', userId)
        .single();

      if (user?.subscription_type === 'free') {
        return res.status(403).json({ error: '需要升级到个人版或企业版才能使用此模板' });
      }
    }

    res.json({ template });
  } catch (error: any) {
    console.error('Get template error:', error);
    res.status(500).json({ error: error.message || '获取模板详情失败' });
  }
});

export default router;
