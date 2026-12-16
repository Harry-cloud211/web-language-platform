import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { optionalAuth, requireAuth, requirePerm } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { like, now, pageParams, pageResult, requireFields, toSummary } from '../utils/helper.js';

const router = Router();
const CATEGORIES = ['discussion', 'question', 'experience', 'resource'];

const POST_LIST_FIELDS = `
  p.id, p.title, p.summary, p.cover, p.language, p.category, p.status,
  p.is_top, p.is_featured, p.view_count, p.like_count, p.comment_count, p.favorite_count,
  p.created_at, p.updated_at, p.author_id,
  u.nickname AS author_name, u.avatar AS author_avatar,
  (SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id
    WHERE ur.user_id = u.id ORDER BY CASE r.code WHEN 'admin' THEN 1 WHEN 'teacher' THEN 2 ELSE 3 END LIMIT 1) AS author_role`;

function attachTags(posts) {
  if (!posts.length) return posts;
  const ids = posts.map((p) => p.id);
  const rows = all(
    `SELECT pt.post_id, t.id, t.name, t.color FROM post_tags pt JOIN tags t ON t.id = pt.tag_id
      WHERE pt.post_id IN (${ids.map(() => '?').join(',')})`,
    ...ids,
  );
  const map = new Map();
  rows.forEach((r) => {
    if (!map.has(r.post_id)) map.set(r.post_id, []);
    map.get(r.post_id).push({ id: r.id, name: r.name, color: r.color });
  });
  return posts.map((p) => ({ ...p, tags: map.get(p.id) || [] }));
}

function attachUserState(posts, userId) {
  if (!userId || !posts.length) return posts.map((p) => ({ ...p, liked: false, favorited: false }));
  const ids = posts.map((p) => p.id);
  const marks = ids.map(() => '?').join(',');
  const liked = new Set(all(`SELECT post_id FROM post_likes WHERE user_id = ? AND post_id IN (${marks})`, userId, ...ids).map((r) => r.post_id));
  const faved = new Set(all(`SELECT post_id FROM favorites WHERE user_id = ? AND post_id IN (${marks})`, userId, ...ids).map((r) => r.post_id));
  return posts.map((p) => ({ ...p, liked: liked.has(p.id), favorited: faved.has(p.id) }));
}

function saveTags(postId, tagIds = []) {
  run('DELETE FROM post_tags WHERE post_id = ?', postId);
  if (!tagIds.length) return;
  const rows = all(`SELECT id FROM tags WHERE id IN (${tagIds.map(() => '?').join(',')})`, ...tagIds.map(Number));
  rows.forEach((t) => run('INSERT OR IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)', postId, t.id));
}

function recordView(post, req) {
  const userId = req.user?.id || null;
  if (userId) {
    const existed = one(
      `SELECT id FROM post_views WHERE post_id = ? AND user_id = ? AND date(created_at) = date('now','localtime')`,
      post.id,
      userId,
    );
    if (existed) return;
  }
  run('INSERT INTO post_views (post_id, user_id, ip, created_at) VALUES (?, ?, ?, ?)', post.id, userId, req.ip || '', now());
  run('UPDATE posts SET view_count = view_count + 1 WHERE id = ?', post.id);
}

/** 帖子列表（公开，支持关键词/标签/分类/语种/排序） */
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = pageParams(req.query);
    const canManage = req.user && (req.user.roleCodes.includes('admin') || req.user.permissions.includes('post:manage'));
    const where = [];
    const params = [];

    if (canManage && req.query.status) {
      where.push('p.status = ?');
      params.push(req.query.status);
    } else {
      where.push(`p.status = 'published'`);
    }
    if (req.query.keyword) {
      where.push('(p.title LIKE ? OR p.summary LIKE ? OR p.content LIKE ?)');
      params.push(like(req.query.keyword), like(req.query.keyword), like(req.query.keyword));
    }
    if (req.query.tagId) {
      where.push('EXISTS (SELECT 1 FROM post_tags pt WHERE pt.post_id = p.id AND pt.tag_id = ?)');
      params.push(Number(req.query.tagId));
    }
    if (req.query.category && req.query.category !== 'all') {
      where.push('p.category = ?');
      params.push(req.query.category);
    }
    if (req.query.language && req.query.language !== 'all') {
      where.push('p.language = ?');
      params.push(req.query.language);
    }
    if (req.query.authorId) {
      where.push('p.author_id = ?');
      params.push(Number(req.query.authorId));
    }
    if (req.query.mine && req.user) {
      where.push('p.author_id = ?');
      params.push(req.user.id);
    }
    if (req.query.favorite && req.user) {
      where.push('EXISTS (SELECT 1 FROM favorites f WHERE f.post_id = p.id AND f.user_id = ?)');
      params.push(req.user.id);
    }
    const whereSql = where.join(' AND ');
    let orderBy = 'p.is_top DESC, p.created_at DESC';
    if (req.query.sort === 'hot') {
      orderBy = `p.is_top DESC, (p.view_count * 0.3 + p.like_count * 3 + p.comment_count * 5 + p.favorite_count * 2) DESC, p.created_at DESC`;
    } else if (req.query.sort === 'featured') {
      orderBy = 'p.is_featured DESC, p.is_top DESC, p.created_at DESC';
    }

    const total = one(`SELECT COUNT(*) c FROM posts p WHERE ${whereSql}`, ...params).c;
    const list = all(
      `SELECT ${POST_LIST_FIELDS} FROM posts p JOIN users u ON u.id = p.author_id
        WHERE ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      ...params,
      pageSize,
      offset,
    );
    ok(res, pageResult(attachUserState(attachTags(list), req.user?.id), Number(total), page, pageSize));
  }),
);

/** 我的帖子 / 我的收藏 */
router.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const where = ['p.author_id = ?', `p.status <> 'deleted'`];
    const params = [req.user.id];
    if (req.query.keyword) {
      where.push('p.title LIKE ?');
      params.push(like(req.query.keyword));
    }
    const total = one(`SELECT COUNT(*) c FROM posts p WHERE ${where.join(' AND ')}`, ...params).c;
    const list = all(
      `SELECT ${POST_LIST_FIELDS} FROM posts p JOIN users u ON u.id = p.author_id
        WHERE ${where.join(' AND ')} ORDER BY p.created_at DESC`,
      ...params,
    );
    ok(res, pageResult(list, Number(total), 1, list.length || 1));
  }),
);

router.get(
  '/favorites',
  requireAuth,
  asyncHandler(async (req, res) => {
    const list = all(
      `SELECT ${POST_LIST_FIELDS}, f.created_at AS favorite_at
         FROM favorites f JOIN posts p ON p.id = f.post_id JOIN users u ON u.id = p.author_id
        WHERE f.user_id = ? AND p.status = 'published' ORDER BY f.created_at DESC`,
      req.user.id,
    );
    ok(res, attachUserState(attachTags(list), req.user.id));
  }),
);

/** 帖子详情 */
router.get(
  '/:id(\\d+)',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const post = one(
      `SELECT ${POST_LIST_FIELDS}, p.content, u.bio AS author_bio, u.level AS author_level
         FROM posts p JOIN users u ON u.id = p.author_id WHERE p.id = ?`,
      req.params.id,
    );
    if (!post || post.status === 'deleted') throw new ApiError('帖子不存在或已删除', 404);
    const canManage =
      req.user && (req.user.roleCodes.includes('admin') || req.user.permissions.includes('post:manage'));
    if (post.status !== 'published' && req.user?.id !== post.author_id && !canManage) {
      throw new ApiError('该帖子暂不可见', 403);
    }
    recordView(post, req);
    const [withTags] = attachTags([post]);
    const [withState] = attachUserState([withTags], req.user?.id);
    ok(res, { ...withState, view_count: withState.view_count });
  }),
);

function validatePayload(body) {
  const missing = requireFields(body, ['title', 'content']);
  if (missing.length) throw new ApiError('标题和正文不能为空');
  const title = String(body.title).trim();
  if (title.length < 4 || title.length > 80) throw new ApiError('标题长度需在 4-80 字之间');
  if (toSummary(body.content, 5000).length < 5) throw new ApiError('正文内容太短');
  const category = CATEGORIES.includes(body.category) ? body.category : 'discussion';
  return { title, category };
}

router.post(
  '/',
  requireAuth,
  requirePerm('post:create'),
  asyncHandler(async (req, res) => {
    const { title, category } = validatePayload(req.body);
    const created = now();
    const cover = req.body.cover || String(req.body.content).match(/<img[^>]+src="([^"]+)"/)?.[1] || '';
    const id = run(
      `INSERT INTO posts (title, content, summary, cover, author_id, language, category, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)`,
      title,
      req.body.content,
      toSummary(req.body.content),
      cover,
      req.user.id,
      req.body.language || '英语',
      category,
      created,
      created,
    ).id;
    saveTags(id, req.body.tagIds || []);
    ok(res, { id }, '发布成功');
  }),
);

router.put(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = one('SELECT * FROM posts WHERE id = ?', req.params.id);
    if (!post) throw new ApiError('帖子不存在', 404);
    const canManage = req.user.permissions.includes('post:manage');
    if (post.author_id !== req.user.id && !canManage) throw new ApiError('只能编辑自己的帖子', 403);
    const { title, category } = validatePayload({ ...post, ...req.body });
    const content = req.body.content ?? post.content;
    run(
      `UPDATE posts SET title = ?, content = ?, summary = ?, category = ?, language = ?, updated_at = ?
        WHERE id = ?`,
      title,
      content,
      toSummary(content),
      category,
      req.body.language || post.language,
      now(),
      post.id,
    );
    if (req.body.tagIds) saveTags(post.id, req.body.tagIds);
    ok(res, { id: post.id }, '修改成功');
  }),
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = one('SELECT * FROM posts WHERE id = ?', req.params.id);
    if (!post) throw new ApiError('帖子不存在', 404);
    const canManage = req.user.permissions.includes('post:manage');
    if (post.author_id !== req.user.id && !canManage) throw new ApiError('只能删除自己的帖子', 403);
    run(`UPDATE posts SET status = 'deleted', updated_at = ? WHERE id = ?`, now(), post.id);
    ok(res, null, '帖子已删除');
  }),
);

/** 管理员：审核/下架/恢复 */
router.put(
  '/:id/status',
  requireAuth,
  requirePerm('post:audit'),
  asyncHandler(async (req, res) => {
    const status = String(req.body.status || '');
    if (!['published', 'hidden', 'pending'].includes(status)) throw new ApiError('状态参数不合法');
    const post = one('SELECT * FROM posts WHERE id = ?', req.params.id);
    if (!post) throw new ApiError('帖子不存在', 404);
    run('UPDATE posts SET status = ?, updated_at = ? WHERE id = ?', status, now(), post.id);
    run(
      `INSERT INTO notifications (user_id, type, title, content, link, created_at) VALUES (?, 'audit', ?, ?, ?, ?)`,
      post.author_id,
      status === 'published' ? '你的帖子已通过审核' : status === 'hidden' ? '你的帖子已被下架' : '你的帖子进入待审核',
      `《${post.title}》${req.body.remark ? ` 理由：${req.body.remark}` : ''}`,
      `/post/${post.id}`,
      now(),
    );
    ok(res, null, '状态已更新');
  }),
);

router.put(
  '/:id/top',
  requireAuth,
  requirePerm('post:manage'),
  asyncHandler(async (req, res) => {
    const post = one('SELECT * FROM posts WHERE id = ?', req.params.id);
    if (!post) throw new ApiError('帖子不存在', 404);
    run(
      'UPDATE posts SET is_top = ?, is_featured = ? WHERE id = ?',
      req.body.isTop === undefined ? post.is_top : Number(req.body.isTop) ? 1 : 0,
      req.body.isFeatured === undefined ? post.is_featured : Number(req.body.isFeatured) ? 1 : 0,
      post.id,
    );
    ok(res, null, '已更新推荐设置');
  }),
);

/** 点赞 / 取消点赞 */
router.post(
  '/:id/like',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = one(`SELECT id, like_count, author_id, title FROM posts WHERE id = ?`, req.params.id);
    if (!post) throw new ApiError('帖子不存在', 404);
    const existed = one('SELECT 1 x FROM post_likes WHERE user_id = ? AND post_id = ?', req.user.id, post.id);
    if (existed) {
      run('DELETE FROM post_likes WHERE user_id = ? AND post_id = ?', req.user.id, post.id);
      run('UPDATE posts SET like_count = MAX(like_count - 1, 0) WHERE id = ?', post.id);
      return ok(res, { liked: false, likeCount: Math.max(post.like_count - 1, 0) }, '已取消点赞');
    }
    run('INSERT INTO post_likes (user_id, post_id, created_at) VALUES (?, ?, ?)', req.user.id, post.id, now());
    run('UPDATE posts SET like_count = like_count + 1 WHERE id = ?', post.id);
    if (post.author_id && post.author_id !== req.user.id) {
      run(
        `INSERT INTO notifications (user_id, type, title, content, link, created_at) VALUES (?, 'like', ?, ?, ?, ?)`,
        post.author_id,
        '收到新的点赞',
        `${req.user.nickname} 点赞了你的帖子《${post.title}》`,
        `/post/${post.id}`,
        now(),
      );
    }
    ok(res, { liked: true, likeCount: post.like_count + 1 }, '点赞成功');
  }),
);

/** 收藏 / 取消收藏 */
router.post(
  '/:id/favorite',
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = one('SELECT id, favorite_count FROM posts WHERE id = ?', req.params.id);
    if (!post) throw new ApiError('帖子不存在', 404);
    const existed = one('SELECT 1 x FROM favorites WHERE user_id = ? AND post_id = ?', req.user.id, post.id);
    if (existed) {
      run('DELETE FROM favorites WHERE user_id = ? AND post_id = ?', req.user.id, post.id);
      run('UPDATE posts SET favorite_count = MAX(favorite_count - 1, 0) WHERE id = ?', post.id);
      return ok(res, { favorited: false, favoriteCount: Math.max(post.favorite_count - 1, 0) }, '已取消收藏');
    }
    run('INSERT INTO favorites (user_id, post_id, created_at) VALUES (?, ?, ?)', req.user.id, post.id, now());
    run('UPDATE posts SET favorite_count = favorite_count + 1 WHERE id = ?', post.id);
    ok(res, { favorited: true, favoriteCount: post.favorite_count + 1 }, '收藏成功');
  }),
);

export default router;
