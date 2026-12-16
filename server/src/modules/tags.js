import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { requireAuth, requirePerm } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { now, requireFields } from '../utils/helper.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const list = all(
      `SELECT t.id, t.name, t.color, t.description, t.created_at,
              (SELECT COUNT(*) FROM post_tags pt JOIN posts p ON p.id = pt.post_id
                WHERE pt.tag_id = t.id AND p.status = 'published') AS post_count
         FROM tags t ORDER BY post_count DESC, t.id`,
    );
    ok(res, list.map((t) => ({ ...t, post_count: Number(t.post_count) })));
  }),
);

router.use(requireAuth);

router.post(
  '/',
  requirePerm('tag:manage'),
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['name']);
    if (missing.length) throw new ApiError('标签名称不能为空');
    const { name, color = '#409eff', description = '' } = req.body;
    const trimmed = String(name).trim();
    if (trimmed.length > 12) throw new ApiError('标签名称不超过12个字');
    if (one('SELECT id FROM tags WHERE name = ?', trimmed)) throw new ApiError('标签已存在');
    const id = run('INSERT INTO tags (name, color, description, created_at) VALUES (?, ?, ?, ?)', trimmed, color, description, now()).id;
    ok(res, { id }, '标签创建成功');
  }),
);

router.put(
  '/:id',
  requirePerm('tag:manage'),
  asyncHandler(async (req, res) => {
    const tag = one('SELECT * FROM tags WHERE id = ?', req.params.id);
    if (!tag) throw new ApiError('标签不存在', 404);
    const { name = tag.name, color = tag.color, description = tag.description } = req.body;
    if (name !== tag.name && one('SELECT id FROM tags WHERE name = ? AND id <> ?', name, tag.id)) {
      throw new ApiError('标签名称已存在');
    }
    run('UPDATE tags SET name = ?, color = ?, description = ? WHERE id = ?', name, color, description, tag.id);
    ok(res, null, '标签已更新');
  }),
);

router.delete(
  '/:id',
  requirePerm('tag:manage'),
  asyncHandler(async (req, res) => {
    const tag = one('SELECT * FROM tags WHERE id = ?', req.params.id);
    if (!tag) throw new ApiError('标签不存在', 404);
    run('DELETE FROM post_tags WHERE tag_id = ?', tag.id);
    run('DELETE FROM tags WHERE id = ?', tag.id);
    ok(res, null, '标签已删除');
  }),
);

export default router;
