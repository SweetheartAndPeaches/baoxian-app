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
      .single();

    if (existing) {
      return res.json({ success: true, message: '已收藏', favorite: existing });
    }

    // 添加收藏
    const { data: favorite, error } = await client
      .from('user_favorites')
      .insert({ user_id: userId, target_type: targetType, target_id: targetId })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, favorite });
  } catch (error: any) {
    console.error('Add favorite error:', error);
    res.status(500).json({ error: error.message || '添加收藏失败' });
  }
});

// 取消收藏
router.delete('/:favoriteId', async (req, res) => {
  try {
    const { favoriteId } = req.params;
    const client = getSupabaseClient();

    const { error } = await client
      .from('user_favorites')
      .delete()
      .eq('id', favoriteId);

    if (error) throw error;

    res.json({ success: true, message: '收藏已取消' });
  } catch (error: any) {
    console.error('Remove favorite error:', error);
    res.status(500).json({ error: error.message || '取消收藏失败' });
  }
});

// 获取用户收藏列表
router.get('/:userId/favorites', async (req, res) => {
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

    res.json({ favorites: data });
  } catch (error: any) {
    console.error('Get favorites error:', error);
    res.status(500).json({ error: error.message || '获取收藏列表失败' });
  }
});

export default router;
