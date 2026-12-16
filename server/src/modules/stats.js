import { Router } from 'express';
import { all, count, one } from '../db/index.js';
import { requireAuth, requirePerm } from '../middleware/auth.js';
import { asyncHandler, ok } from '../utils/response.js';
import { dateOnly } from '../utils/helper.js';

const router = Router();
router.use(requireAuth);

const CATEGORY_LABEL = { discussion: '交流讨论', question: '学习提问', experience: '经验分享', resource: '资源推荐' };

const STOP_WORDS = new Set(['这个', '那个', '我们', '你们', '他们', '什么', '怎么', '可以', '如何', '一个', '没有', '就是', '自己', '为什么', '有没有', '请问', '大家']);

/** 简易中文/英文热词抽取：标签 + 标题 2-3 元组 + 英文单词 */
function extractHotWords(limit = 12) {
  const counter = new Map();
  const add = (word, weight = 1) => {
    const w = String(word || '').trim();
    if (!w || w.length < 2 || STOP_WORDS.has(w)) return;
    counter.set(w, (counter.get(w) || 0) + weight);
  };
  all(`SELECT t.name, COUNT(pt.post_id) c FROM tags t JOIN post_tags pt ON pt.tag_id = t.id GROUP BY t.id`)
    .forEach((row) => add(row.name, Number(row.c) * 2));
  all(`SELECT title FROM posts WHERE status = 'published'`).forEach(({ title }) => {
    (title.match(/[a-zA-Z][a-zA-Z' ]{2,}/g) || []).forEach((w) => add(w.trim().toLowerCase()));
    (title.match(/[\u4e00-\u9fa5]+/g) || []).forEach((seg) => {
      for (let n = 2; n <= 3; n += 1) {
        for (let i = 0; i + n <= seg.length; i += 1) add(seg.slice(i, i + n));
      }
    });
  });
  return [...counter.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, value]) => ({ name, value }));
}

router.get(
  '/overview',
  requirePerm('stats:view'),
  asyncHandler(async (req, res) => {
    const days = Math.min(30, Math.max(7, Number(req.query.days) || 14));
    const dates = [];
    for (let i = days - 1; i >= 0; i -= 1) dates.push(dateOnly(-i));

    const seriesOf = (sql) => {
      const rows = all(sql, dates[0]);
      const map = new Map(rows.map((r) => [r.d, Number(r.c)]));
      return dates.map((d) => map.get(d) || 0);
    };
    const trend = {
      dates,
      posts: seriesOf(`SELECT date(created_at) d, COUNT(*) c FROM posts WHERE date(created_at) >= ? GROUP BY d`),
      comments: seriesOf(`SELECT date(created_at) d, COUNT(*) c FROM comments WHERE date(created_at) >= ? GROUP BY d`),
      views: seriesOf(`SELECT date(created_at) d, COUNT(*) c FROM post_views WHERE date(created_at) >= ? GROUP BY d`),
      users: seriesOf(`SELECT date(created_at) d, COUNT(*) c FROM users WHERE date(created_at) >= ? GROUP BY d`),
    };

    const cards = {
      users: count('SELECT COUNT(*) FROM users'),
      students: count(`SELECT COUNT(DISTINCT u.id) FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.code = 'student'`),
      teachers: count(`SELECT COUNT(DISTINCT u.id) FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.code = 'teacher'`),
      posts: count(`SELECT COUNT(*) FROM posts WHERE status = 'published'`),
      comments: count(`SELECT COUNT(*) FROM comments WHERE status = 'approved'`),
      pendingComments: count(`SELECT COUNT(*) FROM comments WHERE status = 'pending'`),
      views: count('SELECT COUNT(*) FROM post_views'),
      likes: count('SELECT COUNT(*) FROM post_likes'),
      favorites: count('SELECT COUNT(*) FROM favorites'),
      materials: count(`SELECT COUNT(*) FROM materials WHERE status = 'published'`),
      classes: count('SELECT COUNT(*) FROM classes'),
      announcements: count(`SELECT COUNT(*) FROM announcements WHERE status = 'published'`),
      todayPosts: count(`SELECT COUNT(*) FROM posts WHERE date(created_at) = date('now','localtime')`),
      todayViews: count(`SELECT COUNT(*) FROM post_views WHERE date(created_at) = date('now','localtime')`),
      messages: count('SELECT COUNT(*) FROM messages'),
    };

    const categoryRows = all(`SELECT category, COUNT(*) c FROM posts WHERE status = 'published' GROUP BY category`);
    const languageRows = all(`SELECT language, COUNT(*) c FROM posts WHERE status = 'published' GROUP BY language`);
    const roleRows = all(
      `SELECT r.name AS name, COUNT(DISTINCT ur.user_id) AS value FROM roles r
         LEFT JOIN user_roles ur ON ur.role_id = r.id GROUP BY r.id ORDER BY r.id`,
    );

    const topPosts = all(
      `SELECT p.id, p.title, p.view_count, p.like_count, p.comment_count, p.favorite_count, u.nickname AS author_name
         FROM posts p JOIN users u ON u.id = p.author_id
        WHERE p.status = 'published'
        ORDER BY (p.view_count * 0.3 + p.like_count * 3 + p.comment_count * 5 + p.favorite_count * 2) DESC LIMIT 8`,
    );

    const recentUsers = all(
      `SELECT u.id, u.nickname, u.username, u.avatar, u.created_at,
              (SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id LIMIT 1) AS role_name
         FROM users u ORDER BY u.id DESC LIMIT 6`,
    );

    ok(res, {
      cards,
      trend,
      hotWords: extractHotWords(),
      categoryDistribution: categoryRows.map((r) => ({ name: CATEGORY_LABEL[r.category] || '其他', value: Number(r.c) })),
      languageDistribution: languageRows.map((r) => ({ name: r.language, value: Number(r.c) })),
      roleDistribution: roleRows.map((r) => ({ name: r.name, value: Number(r.value) })),
      topPosts,
      recentUsers,
    });
  }),
);

/** 首页概览：按角色返回不同卡片 */
router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const me = req.user.id;
    const role = req.user.primaryRole;
    if (role === 'admin' || req.user.roleCodes.includes('admin')) {
      const cards = [
        { label: '注册用户', value: count('SELECT COUNT(*) FROM users'), hint: '全部账号' },
        { label: '发布帖子', value: count(`SELECT COUNT(*) FROM posts WHERE status = 'published'`), hint: '已发布' },
        { label: '待审核评论', value: count(`SELECT COUNT(*) FROM comments WHERE status = 'pending'`), hint: '需处理' },
        { label: '累计浏览', value: count('SELECT COUNT(*) FROM post_views'), hint: '全站' },
      ];
      const latestUsers = all(
        `SELECT u.id, u.nickname, u.username, u.avatar, u.created_at,
                (SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id LIMIT 1) role_name
           FROM users u ORDER BY u.id DESC LIMIT 5`,
      );
      const pending = all(
        `SELECT c.id, c.content, c.created_at, u.nickname AS user_name, p.title AS post_title
           FROM comments c JOIN users u ON u.id = c.user_id JOIN posts p ON p.id = c.post_id
          WHERE c.status = 'pending' ORDER BY c.id DESC LIMIT 5`,
      );
      return ok(res, { role, cards, latestUsers, pendingComments: pending });
    }

    if (role === 'teacher') {
      const cards = [
        { label: '我的资料', value: count('SELECT COUNT(*) FROM materials WHERE teacher_id = ?', me), hint: '已发布' },
        { label: '我的班级', value: count('SELECT COUNT(*) FROM classes WHERE teacher_id = ?', me), hint: '个班级' },
        { label: '班级学生', value: count('SELECT COUNT(*) FROM class_members cm JOIN classes c ON c.id = cm.class_id WHERE c.teacher_id = ?', me), hint: '人' },
        { label: '待回私信', value: count('SELECT COUNT(*) FROM messages WHERE to_id = ? AND is_read = 0', me), hint: '条未读' },
      ];
      const questions = all(
        `SELECT p.id, p.title, p.created_at, p.comment_count, u.nickname AS author_name
           FROM posts p JOIN users u ON u.id = p.author_id
          WHERE p.category = 'question' AND p.status = 'published' ORDER BY p.comment_count ASC, p.created_at DESC LIMIT 6`,
      );
      const materials = all(
        `SELECT id, title, type, download_count, created_at FROM materials WHERE teacher_id = ? ORDER BY created_at DESC LIMIT 5`,
        me,
      );
      return ok(res, { role, cards, questions, materials });
    }

    const cards = [
      { label: '我的帖子', value: count(`SELECT COUNT(*) FROM posts WHERE author_id = ? AND status = 'published'`, me), hint: '已发布' },
      { label: '我的评论', value: count(`SELECT COUNT(*) FROM comments WHERE user_id = ? AND status = 'approved'`, me), hint: '条' },
      { label: '我的收藏', value: count('SELECT COUNT(*) FROM favorites WHERE user_id = ?', me), hint: '篇' },
      { label: '加入班级', value: count('SELECT COUNT(*) FROM class_members WHERE user_id = ?', me), hint: '个' },
    ];
    const myPosts = all(
      `SELECT id, title, view_count, like_count, comment_count, created_at FROM posts
        WHERE author_id = ? AND status = 'published' ORDER BY created_at DESC LIMIT 5`,
      me,
    );
    const recommend = all(
      `SELECT p.id, p.title, p.language, p.view_count, p.like_count, u.nickname AS author_name
         FROM posts p JOIN users u ON u.id = p.author_id
        WHERE p.status = 'published' AND p.author_id <> ?
        ORDER BY (p.like_count * 3 + p.comment_count * 2 + p.view_count * 0.2) DESC LIMIT 5`,
      me,
    );
    const materials = all(
      `SELECT m.id, m.title, m.type, m.language, m.download_count, u.nickname AS teacher_name
         FROM materials m JOIN users u ON u.id = m.teacher_id
        WHERE m.status = 'published' ORDER BY m.created_at DESC LIMIT 5`,
    );
    return ok(res, { role: 'student', cards, myPosts, recommend, materials });
  }),
);

export default router;
