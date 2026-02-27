import { Router } from 'express';
import { getSupabaseClient } from '../storage/database/supabase-client';

const router = Router();

// 用户注册/登录
router.post('/login', async (req, res) => {
  try {
    const { phone, nickname, avatar } = req.body;

    if (!phone) {
      return res.status(400).json({ error: '手机号不能为空' });
    }

    const client = getSupabaseClient();

    // 查找或创建用户
    const { data: existingUser, error: findError } = await client
      .from('users')
      .select('*')
      .eq('phone', phone)
      .single();

    if (findError && findError.code !== 'PGRST116') {
      throw findError;
    }

    let user;
    if (existingUser) {
      user = existingUser;
    } else {
      // 创建新用户
      const { data: newUser, error: createError } = await client
        .from('users')
        .insert({ phone, nickname, avatar })
        .select()
        .single();

      if (createError) throw createError;
      user = newUser;
    }

    res.json({ user });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message || '登录失败' });
  }
});

// 获取用户信息
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;

    res.json({ user: data });
  } catch (error: any) {
    console.error('Get user error:', error);
    res.status(500).json({ error: error.message || '获取用户信息失败' });
  }
});

// 更新用户信息
router.put('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const updates = req.body;
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json({ user: data });
  } catch (error: any) {
    console.error('Update user error:', error);
    res.status(500).json({ error: error.message || '更新用户信息失败' });
  }
});

// 获取用户生成次数统计
router.get('/:userId/limits', async (req, res) => {
  try {
    const { userId } = req.params;
    const { month } = req.query;
    const currentMonth = month as string || new Date().toISOString().slice(0, 7);
    const client = getSupabaseClient();

    // 获取当月各类型生成次数
    const { data: limits, error } = await client
      .from('generation_limits')
      .select('*')
      .eq('user_id', userId)
      .eq('month', currentMonth);

    if (error) throw error;

    res.json({ limits });
  } catch (error: any) {
    console.error('Get limits error:', error);
    res.status(500).json({ error: error.message || '获取生成次数失败' });
  }
});

export default router;
