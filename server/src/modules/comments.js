import { Router } from 'express';
import { all, count, one, run } from '../db/index.js';
import { optionalAuth, requireAuth, requirePerm } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { like, now, pageParams, pageResult, requireFields } from '../utils/helper.js';
import { config } from '../config.js';

const router = Router();

/** 演示用敏感词库：命中后评论进入人工审核队列（管理员可在后台审核） */
const SENSITIVE_WORDS = ['加微信', '代写', '刷单', '赌博', '博彩', '色情', '办证', '广告推广', 'fuck', 'shit', '代考'];

export function hitSensitive(text = '') {
  const lower = String(text).toLowerCase();
  return SENSITIVE_WORDS.find((w) => lower.includes(w.toLowerCase())) || '';
}

const COMMENT_FIELDS = `
  c.id, c.post_id, c.user_id, c.parent_id, c.content, c.status, c.like_count, c.audit_remark,
  c.created_at, u.nickname AS user_name, u.avatar AS user_avatar,
  (SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id LIMIT 1) AS user_role`;

/** 某帖子的评论（树形结构，仅显示审核通过） */
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const postId = Number(req.query.postId);
    if (!postId) throw new ApiError('缺少帖子ID');
    const rows = all(
      `SELECT ${COMMENT_FIELDS} FROM comments c JOIN users u ON u.id = c.user_id
        WHERE c.post_id = ? AND c.status = 'approved' ORDER BY c.created_at ASC`,
      postId,
    );
    const likedSet = new Set();
    if (req.user) {
      all('SELECT comment_id FROM comment_likes WHERE user_id = ?', req.user.id).forEach((r) => likedSet.add(r.comment_id));
    }
    const map = new Map();
    rows.forEach((c) => map.set(c.id, { ...c, liked: likedSet.has(c.id), children: [] }));
    const roots = [];
    map.forEach((c) => {
      if (c.parent_id && map.has(c.parent_id)) map.get(c.parent_id).children.push(c);
      else roots.push(c);
    });
    ok(res, { list: roots, total: rows.length });
  }),
);

/** 管理端：评论列表（可按状态筛选） */
router.get(
  '/manage',
  requireAuth,
  requirePerm('comment:audit'),
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = pageParams(req.query);
    const where = ['1 = 1'];
    const params = [];
    if (req.query.status && req.query.status !== 'all') {
      where.push('c.status = ?');
      params.push(req.query.status);
    }
    if (req.query.keyword) {
      where.push('c.content LIKE ?');
      params.push(like(req.query.keyword));
    }
    const whereSql = where.join(' AND ');
    const total = one(`SELECT COUNT(*) c FROM comments c WHERE ${whereSql}`, ...params).c;
    const list = all(
      `SELECT ${COMMENT_FIELDS}, p.title AS post_title FROM comments c
         JOIN users u ON u.id = c.user_id JOIN posts p ON p.id = c.post_id
        WHERE ${whereSql} ORDER BY CASE c.status WHEN 'pending' THEN 0 ELSE 1 END, c.created_at DESC
        LIMIT ? OFFSET ?`,
      ...params,
      pageSize,
      offset,
    );
    const stats = {
      pending: count(`SELECT COUNT(*) FROM comments WHERE status = 'pending'`),
      approved: count(`SELECT COUNT(*) FROM comments WHERE status = 'approved'`),
      rejected: count(`SELECT COUNT(*) FROM comments WHERE status = 'rejected'`),
    };
    ok(res, { ...pageResult(list, Number(total), page, pageSize), stats });
  }),
);

router.use(requireAuth);

router.post(
  '/',
  requirePerm('comment:create'),
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['postId', 'content']);
    if (missing.length) throw new ApiError('评论内容不能为空');
    const content = String(req.body.content).trim();
    if (content.length > 500) throw new ApiError('评论不超过500字');
    const post = one('SELECT id, title, author_id FROM posts WHERE id = ? AND status = ?', Number(req.body.postId), 'published');
    if (!post) throw new ApiError('帖子不存在');
    let parentId = req.body.parentId ? Number(req.body.parentId) : null;
    if (parentId) {
      const parent = one('SELECT id, post_id, user_id FROM comments WHERE id = ?', parentId);
      if (!parent || parent.post_id !== post.id) parentId = null;
      else {
        run(
          `INSERT INTO notifications (user_id, type, title, content, link, created_at) VALUES (?, 'reply', ?, ?, ?, ?)`,
          parent.user_id,
          '收到新的回复',
          `${req.user.nickname} 回复了你的评论：${content.slice(0, 40)}`,
          `/post/${post.id}`,
          now(),
        );
      }
    }
    const sensitive = config.commentAutoReview ? hitSensitive(content) : '';
    const status = sensitive ? 'pending' : 'approved';
    const id = run(
      'INSERT INTO comments (post_id, user_id, parent_id, content, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      post.id,
      req.user.id,
      parentId,
      content,
      status,
      now(),
    ).id;
    if (status === 'approved') {
      run('UPDATE posts SET comment_count = comment_count + 1 WHERE id = ?', post.id);
      if (post.author_id !== req.user.id && !parentId) {
        run(
          `INSERT INTO notifications (user_id, type, title, content, link, created_at) VALUES (?, 'comment', ?, ?, ?, ?)`,
          post.author_id,
          '收到新的评论',
          `${req.user.nickname} 评论了你的帖子《${post.title}》`,
          `/post/${post.id}`,
          now(),
        );
      }
    }
    ok(
      res,
      { id, status },
      status === 'pending' ? '评论包含需人工审核的内容，审核通过后可见' : '评论成功',
    );
  }),
);

router.post(
  '/:id/like',
  asyncHandler(async (req, res) => {
    const comment = one('SELECT id, like_count FROM comments WHERE id = ?', req.params.id);
    if (!comment) throw new ApiError('评论不存在', 404);
    const existed = one('SELECT 1 x FROM comment_likes WHERE user_id = ? AND comment_id = ?', req.user.id, comment.id);
    if (existed) {
      run('DELETE FROM comment_likes WHERE user_id = ? AND comment_id = ?', req.user.id, comment.id);
      run('UPDATE comments SET like_count = MAX(like_count - 1, 0) WHERE id = ?', comment.id);
      return ok(res, { liked: false, likeCount: Math.max(comment.like_count - 1, 0) }, '已取消点赞');
    }
    run('INSERT INTO comment_likes (user_id, comment_id) VALUES (?, ?)', req.user.id, comment.id);
    run('UPDATE comments SET like_count = like_count + 1 WHERE id = ?', comment.id);
    ok(res, { liked: true, likeCount: comment.like_count + 1 }, '点赞成功');
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const comment = one('SELECT * FROM comments WHERE id = ?', req.params.id);
    if (!comment) throw new ApiError('评论不存在', 404);
    const canDelete = comment.user_id === req.user.id || req.user.permissions.includes('comment:delete');
    if (!canDelete) throw new ApiError('无权删除该评论', 403);
    run('DELETE FROM comments WHERE id = ?', comment.id);
    run('DELETE FROM comment_likes WHERE comment_id = ?', comment.id);
    if (comment.status === 'approved') {
      run('UPDATE posts SET comment_count = MAX(comment_count - 1, 0) WHERE id = ?', comment.post_id);
    }
    ok(res, null, '评论已删除');
  }),
);

/** 管理员：评论审核 */
router.put(
  '/:id/audit',
  requirePerm('comment:audit'),
  asyncHandler(async (req, res) => {
    const comment = one('SELECT * FROM comments WHERE id = ?', req.params.id);
    if (!comment) throw new ApiError('评论不存在', 404);
    const status = String(req.body.status || '');
    if (!['approved', 'rejected'].includes(status)) throw new ApiError('审核结果不合法');
    const wasApproved = comment.status === 'approved';
    run(
      'UPDATE comments SET status = ?, audit_remark = ?, audited_by = ?, audited_at = ? WHERE id = ?',
      status,
      req.body.remark || '',
      req.user.id,
      now(),
      comment.id,
    );
    if (status === 'approved' && !wasApproved) {
      run('UPDATE posts SET comment_count = comment_count + 1 WHERE id = ?', comment.post_id);
    }
    if (status === 'rejected' && wasApproved) {
      run('UPDATE posts SET comment_count = MAX(comment_count - 1, 0) WHERE id = ?', comment.post_id);
    }
    run(
      `INSERT INTO notifications (user_id, type, title, content, link, created_at) VALUES (?, 'audit', ?, ?, ?, ?)`,
      comment.user_id,
      status === 'approved' ? '评论审核通过' : '评论未通过审核',
      `${status === 'approved' ? '你的评论已公开展示' : `你的评论被驳回${req.body.remark ? `：${req.body.remark}` : ''}`}`,
      `/post/${comment.post_id}`,
      now(),
    );
    ok(res, null, status === 'approved' ? '已通过审核' : '已驳回');
  }),
);

export default router;
