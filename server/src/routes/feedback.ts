import express from 'express';

const router = express.Router();

/**
 * 提交意见反馈
 * POST /api/v1/feedback
 */
router.post('/', async (req, res) => {
  try {
    // 验证请求数据
    const { content } = req.body;

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: '反馈内容不能为空',
      });
    }

    if (content.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: '反馈内容不能超过1000字',
      });
    }

    // TODO: 将反馈保存到数据库
    // 目前只是记录日志
    console.log('[Feedback] Received feedback:', {
      content: content.trim(),
      timestamp: new Date().toISOString(),
    });

    res.json({
      success: true,
      message: '感谢您的反馈，我们会尽快处理！',
    });
  } catch (error) {
    console.error('[Feedback] Error submitting feedback:', error);
    res.status(500).json({
      success: false,
      message: '提交反馈失败，请稍后重试',
    });
  }
});

export default router;
