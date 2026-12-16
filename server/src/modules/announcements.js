import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { optionalAuth, requireAuth, requirePerm } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { now, pageParams, pageResult, requireFields, toSummary } from '../utils/helper.js';

const router = Router();

const FIELDS = `a.id, a.title, a.summary, a.status, a.is_top, a.view_count, a.published_at, a.created_at,
  u.nickname AS author_name`;

/** 前台公告列表 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = pageParams(req.query);
    const total = one(`SELECT COUNT(*) c FROM announcements WHERE status = 'published'`).c;
    const list = all(
      `SELECT ${FIELDS} FROM announcements a JOIN users u ON u.id = a.author_id
        WHERE a.status = 'published' ORDER BY a.is_top DESC, COALESCE(a.published_at, a.created_at) DESC
        LIMIT ? OFFSET ?`,
      pageSize,
      offset,
    );
    ok(res, pageResult(list, Number(total), page, pageSize));
  }),
);

/** 管理端公告列表 */
router.get(
  '/manage',
  requireAuth,
  requirePerm('announcement:manage'),
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = pageParams(req.query);
    const where = ['1 = 1'];
    const params = [];
    if (req.query.status && req.query.status !== 'all') {
      where.push('a.status = ?');
      params.push(req.query.status);
    }
    const whereSql = where.join(' AND ');
    const total = one(`SELECT COUNT(*) c FROM announcements a WHERE ${whereSql}`, ...params).c;
    const list = all(
      `SELECT ${FIELDS}, a.content FROM announcements a JOIN users u ON u.id = a.author_id
        WHERE ${whereSql} ORDER BY a.id DESC LIMIT ? OFFSET ?`,
      ...params,
      pageSize,
      offset,
    );
    ok(res, pageResult(list, Number(total), page, pageSize));
  }),
);

router.post(
  '/',
  requireAuth,
  requirePerm('announcement:manage'),
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['title', 'content']);
    if (missing.length) throw new ApiError('公告标题和内容不能为空');
    const { title, content, status = 'draft', isTop = 0 } = req.body;
    const created = now();
    const id = run(
      `INSERT INTO announcements (title, content, summary, author_id, status, is_top, published_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      title,
      content,
      toSummary(content, 80),
      req.user.id,
      status === 'published' ? 'published' : 'draft',
      Number(isTop) ? 1 : 0,
      status === 'published' ? created : null,
      created,
      created,
    ).id;
    ok(res, { id }, status === 'published' ? '公告已发布' : '草稿已保存');
  }),
);

router.put(
  '/:id',
  requireAuth,
  requirePerm('announcement:manage'),
  asyncHandler(async (req, res) => {
    const item = one('SELECT * FROM announcements WHERE id = ?', req.params.id);
    if (!item) throw new ApiError('公告不存在', 404);
    const b = req.body;
    const status = b.status ?? item.status;
    run(
      `UPDATE announcements SET title = ?, content = ?, summary = ?, status = ?, is_top = ?,
              published_at = ?, updated_at = ? WHERE id = ?`,
      b.title ?? item.title,
      b.content ?? item.content,
      toSummary(b.content ?? item.content, 80),
      status,
      b.isTop === undefined ? item.is_top : Number(b.isTop) ? 1 : 0,
      status === 'published' ? item.published_at || now() : null,
      now(),
      item.id,
    );
    ok(res, null, '公告已更新');
  }),
);

router.put(
  '/:id/publish',
  requireAuth,
  requirePerm('announcement:manage'),
  asyncHandler(async (req, res) => {
    const item = one('SELECT * FROM announcements WHERE id = ?', req.params.id);
    if (!item) throw new ApiError('公告不存在', 404);
    const publish = req.body.publish !== false;
    run(
      'UPDATE announcements SET status = ?, published_at = ?, updated_at = ? WHERE id = ?',
      publish ? 'published' : 'draft',
      publish ? now() : null,
      now(),
      item.id,
    );
    ok(res, null, publish ? '公告已发布' : '公告已下线');
  }),
);

router.delete(
  '/:id',
  requireAuth,
  requirePerm('announcement:manage'),
  asyncHandler(async (req, res) => {
    run('DELETE FROM announcements WHERE id = ?', req.params.id);
    ok(res, null, '公告已删除');
  }),
);

/** 公告详情（公开） */
router.get(
  '/:id(\\d+)',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const item = one(
      `SELECT a.*, u.nickname AS author_name FROM announcements a JOIN users u ON u.id = a.author_id WHERE a.id = ?`,
      req.params.id,
    );
    if (!item) throw new ApiError('公告不存在', 404);
    run('UPDATE announcements SET view_count = view_count + 1 WHERE id = ?', item.id);
    ok(res, { ...item, view_count: item.view_count + 1 });
  }),
);

export default router;
