import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { requireAuth, requirePerm } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { now, requireFields } from '../utils/helper.js';
import { SUGGESTIONS, generateAnswer } from '../utils/aiEngine.js';

const router = Router();
router.use(requireAuth);

router.get('/suggestions', (req, res) => ok(res, SUGGESTIONS));

router.get(
  '/conversations',
  asyncHandler(async (req, res) => {
    const list = all(
      `SELECT c.id, c.title, c.created_at, c.updated_at,
              (SELECT COUNT(*) FROM ai_messages m WHERE m.conversation_id = c.id) AS message_count
         FROM ai_conversations c WHERE c.user_id = ? ORDER BY c.updated_at DESC`,
      req.user.id,
    );
    ok(res, list);
  }),
);

router.post(
  '/conversations',
  requirePerm('ai:use'),
  asyncHandler(async (req, res) => {
    const title = String(req.body.title || '').trim().slice(0, 30) || '新的对话';
    const id = run(
      'INSERT INTO ai_conversations (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)',
      req.user.id,
      title,
      now(),
      now(),
    ).id;
    ok(res, { id, title }, '已创建新对话');
  }),
);

router.get(
  '/conversations/:id',
  asyncHandler(async (req, res) => {
    const conv = one('SELECT * FROM ai_conversations WHERE id = ? AND user_id = ?', req.params.id, req.user.id);
    if (!conv) throw new ApiError('对话不存在', 404);
    const messages = all(
      'SELECT id, role, content, created_at FROM ai_messages WHERE conversation_id = ? ORDER BY id',
      conv.id,
    );
    ok(res, { conversation: conv, messages });
  }),
);

router.delete(
  '/conversations/:id',
  asyncHandler(async (req, res) => {
    const conv = one('SELECT * FROM ai_conversations WHERE id = ? AND user_id = ?', req.params.id, req.user.id);
    if (!conv) throw new ApiError('对话不存在', 404);
    run('DELETE FROM ai_messages WHERE conversation_id = ?', conv.id);
    run('DELETE FROM ai_conversations WHERE id = ?', conv.id);
    ok(res, null, '对话已删除');
  }),
);

/** 与助手对话 */
router.post(
  '/chat',
  requirePerm('ai:use'),
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['content']);
    if (missing.length) throw new ApiError('请输入你的问题');
    const content = String(req.body.content).trim().slice(0, 1000);
    let conversationId = Number(req.body.conversationId) || 0;
    if (conversationId) {
      const conv = one('SELECT * FROM ai_conversations WHERE id = ? AND user_id = ?', conversationId, req.user.id);
      if (!conv) throw new ApiError('对话不存在', 404);
    } else {
      conversationId = run(
        'INSERT INTO ai_conversations (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)',
        req.user.id,
        content.slice(0, 20),
        now(),
        now(),
      ).id;
    }
    const history = all(
      'SELECT role, content FROM ai_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 6',
      conversationId,
    ).reverse();
    run(
      'INSERT INTO ai_messages (conversation_id, role, content, created_at) VALUES (?, ?, ?, ?)',
      conversationId,
      'user',
      content,
      now(),
    );
    const { answer, source } = await generateAnswer(content, history, req.user);
    run(
      'INSERT INTO ai_messages (conversation_id, role, content, created_at) VALUES (?, ?, ?, ?)',
      conversationId,
      'assistant',
      answer,
      now(),
    );
    run('UPDATE ai_conversations SET updated_at = ? WHERE id = ?', now(), conversationId);
    ok(res, { conversationId, answer, source });
  }),
);

export default router;
