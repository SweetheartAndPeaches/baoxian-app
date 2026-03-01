import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client';

const router = Router();

// 添加收藏
router.post('/', async (req, res) => {
  try {
    const { userId, targetType, targetId } = req.body;

    if (!userId || !targetType || !targetId) {
      return res.status(400).json({ error: 'userId、targetType和targetId不能为空' });
    }

    const client = getSupabaseClient();

    // 检查是否已收藏
    const { data: existing } = await client
      .from('user_favorites')
      .select('*')
      .eq('user_id', userId)
      .eq('target_type', targetType)
      .eq('target_id', targetId)
      .maybeSingle();

    if (existing) {
      return res.json({ success: true, favorite: existing, message: '已收藏' });
    }

    // 添加收藏
    const { data: favorite, error } = await client
      .from('user_favorites')
      .insert({
        user_id: userId,
        target_type: targetType,
        target_id: targetId,
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, favorite });
  } catch (error: any) {
    console.error('Add favorite error:', error);
    res.status(500).json({ error: error.message || '添加收藏失败' });
  }
});

// 删除收藏
router.delete('/:favoriteId', async (req, res) => {
  try {
    const { favoriteId } = req.params;
    const client = getSupabaseClient();

    const { error } = await client
      .from('user_favorites')
      .delete()
      .eq('id', favoriteId);

    if (error) throw error;

    res.json({ success: true });
  } catch (error: any) {
    console.error('Delete favorite error:', error);
    res.status(500).json({ error: error.message || '删除收藏失败' });
  }
});

// 获取用户收藏列表
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { targetType } = req.query;
    const client = getSupabaseClient();

    let query = client
      .from('user_favorites')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (targetType) {
      query = query.eq('target_type', targetType);
    }

    const { data, error } = await query;

    if (error) throw error;

    // 获取详细的收藏内容
    const favoritesWithDetails = await Promise.all(
      data.map(async (fav) => {
        let detail: any = {};

        if (fav.target_type === 'content') {
          const { data: record } = await client
            .from('content_records')
            .select('*')
            .eq('id', fav.target_id)
            .single();

          if (record) {
            detail = {
              id: record.id,
              title: record.result_data?.title || record.prompt?.substring(0, 20) || '生成内容',
              contentType: record.content_type,
              createdAt: record.created_at,
              resultData: record.result_data,
            };
          }
        } else if (fav.target_type === 'template') {
          const { data: template } = await client
            .from('templates')
            .select('*')
            .eq('id', fav.target_id)
            .single();

          if (template) {
            detail = {
              id: template.id,
              title: template.title,
              description: template.description,
              type: template.type,
            };
          }
        } else if (fav.target_type === 'scenario') {
          const { data: scenario } = await client
            .from('scenarios')
            .select('*')
            .eq('id', fav.target_id)
            .single();

          if (scenario) {
            detail = {
              id: scenario.id,
              title: scenario.title,
              description: scenario.description,
              type: scenario.type,
            };
          }
        }

        return {
          id: fav.id,
          targetType: fav.target_type,
          targetId: fav.target_id,
          detail,
          createdAt: fav.created_at,
        };
      })
    );

    res.json({ favorites: favoritesWithDetails });
  } catch (error: any) {
    console.error('Get favorites error:', error);
    res.status(500).json({ error: error.message || '获取收藏列表失败' });
  }
});

export default router;
