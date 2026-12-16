import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler, ok } from '../utils/response.js';
import { pageParams, pageResult } from '../utils/helper.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = pageParams(req.query);
    const where = ['user_id = ?'];
    const params = [req.user.id];
    if (req.query.unread === '1') where.push('is_read = 0');
    const whereSql = where.join(' AND ');
    const total = one(`SELECT COUNT(*) c FROM notifications WHERE ${whereSql}`, ...params).c;
    const list = all(
      `SELECT id, type, title, content, link, is_read, created_at FROM notifications
        WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      ...params,
      pageSize,
      offset,
    );
    const unread = one('SELECT COUNT(*) c FROM notifications WHERE user_id = ? AND is_read = 0', req.user.id).c;
    ok(res, { ...pageResult(list, Number(total), page, pageSize), unread: Number(unread) });
  }),
);

router.put(
  '/:id/read',
  asyncHandler(async (req, res) => {
    run('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', req.params.id, req.user.id);
    ok(res, null, '已读');
  }),
);

router.put(
  '/read-all',
  asyncHandler(async (req, res) => {
    run('UPDATE notifications SET is_read = 1 WHERE user_id = ?', req.user.id);
    ok(res, null, '全部已读');
  }),
);

export default router;
