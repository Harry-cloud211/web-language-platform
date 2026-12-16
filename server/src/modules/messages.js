import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { requireAuth, requirePerm } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { now, requireFields } from '../utils/helper.js';

const router = Router();
router.use(requireAuth);

/** 可咨询教师列表 */
router.get(
  '/consultants',
  requirePerm('message:send'),
  asyncHandler(async (req, res) => {
    const list = all(
      `SELECT u.id, u.nickname, u.avatar, u.bio, u.language, u.accept_consult, u.consult_intro
         FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id
        WHERE r.code = 'teacher' AND u.status = 1
        ORDER BY u.accept_consult DESC, u.id`,
    );
    ok(res, list);
  }),
);

/** 会话列表：教师看学生，学生看教师 */
router.get(
  '/conversations',
  asyncHandler(async (req, res) => {
    const me = req.user.id;
    const contacts = all(
      `SELECT DISTINCT CASE WHEN from_id = ? THEN to_id ELSE from_id END AS uid FROM messages WHERE from_id = ? OR to_id = ?`,
      me,
      me,
      me,
    ).map((r) => r.uid);
    const list = contacts
      .map((uid) => {
        const user = one(
          `SELECT u.id, u.nickname, u.avatar, u.language,
                  (SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id LIMIT 1) AS role_name
             FROM users u WHERE u.id = ?`,
          uid,
        );
        if (!user) return null;
        const last = one(
          `SELECT content, created_at, from_id FROM messages
            WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)
            ORDER BY id DESC LIMIT 1`,
          me,
          uid,
          uid,
          me,
        );
        const unread = one('SELECT COUNT(*) c FROM messages WHERE from_id = ? AND to_id = ? AND is_read = 0', uid, me).c;
        return { ...user, lastMessage: last?.content || '', lastTime: last?.created_at || '', lastFromMe: last?.from_id === me, unread: Number(unread) };
      })
      .filter(Boolean)
      .sort((a, b) => (a.lastTime < b.lastTime ? 1 : -1));
    ok(res, list);
  }),
);

/** 与某人的聊天记录 */
router.get(
  '/chat/:userId',
  asyncHandler(async (req, res) => {
    const other = Number(req.params.userId);
    const user = one(
      `SELECT u.id, u.nickname, u.avatar, u.bio, u.language, u.accept_consult, u.consult_intro,
              (SELECT r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id LIMIT 1) AS role_name
         FROM users u WHERE u.id = ?`,
      other,
    );
    if (!user) throw new ApiError('用户不存在', 404);
    const list = all(
      `SELECT id, from_id, to_id, content, is_read, created_at FROM messages
        WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?) ORDER BY id ASC`,
      req.user.id,
      other,
      other,
      req.user.id,
    );
    run('UPDATE messages SET is_read = 1 WHERE from_id = ? AND to_id = ? AND is_read = 0', other, req.user.id);
    ok(res, { user, list });
  }),
);

router.post(
  '/',
  requirePerm('message:send'),
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['toId', 'content']);
    if (missing.length) throw new ApiError('请填写消息内容');
    const toId = Number(req.body.toId);
    const content = String(req.body.content).trim();
    if (content.length > 1000) throw new ApiError('单条消息不超过1000字');
    if (toId === req.user.id) throw new ApiError('不能给自己发私信');
    const target = one(
      `SELECT u.id, u.nickname, u.accept_consult,
              (SELECT r.code FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id LIMIT 1) AS role_code
         FROM users u WHERE u.id = ? AND u.status = 1`,
      toId,
    );
    if (!target) throw new ApiError('接收方不存在');
    if (target.role_code === 'teacher' && !target.accept_consult) {
      throw new ApiError('该教师暂未开启私信咨询');
    }
    const id = run('INSERT INTO messages (from_id, to_id, content, created_at) VALUES (?, ?, ?, ?)', req.user.id, toId, content, now()).id;
    ok(res, { id }, '消息已发送');
  }),
);

router.put(
  '/read/:userId',
  asyncHandler(async (req, res) => {
    run('UPDATE messages SET is_read = 1 WHERE from_id = ? AND to_id = ? AND is_read = 0', Number(req.params.userId), req.user.id);
    ok(res, null, '已读');
  }),
);

router.get(
  '/unread-count',
  asyncHandler(async (req, res) => {
    const c = one('SELECT COUNT(*) c FROM messages WHERE to_id = ? AND is_read = 0', req.user.id).c;
    ok(res, { count: Number(c) });
  }),
);

/** 教师开启/关闭咨询 */
router.put(
  '/consult-setting',
  requirePerm('message:consult'),
  asyncHandler(async (req, res) => {
    const accept = Number(req.body.acceptConsult) ? 1 : 0;
    run(
      'UPDATE users SET accept_consult = ?, consult_intro = ?, updated_at = ? WHERE id = ?',
      accept,
      req.body.consultIntro ?? req.user.consult_intro ?? '',
      now(),
      req.user.id,
    );
    ok(res, { acceptConsult: accept }, accept ? '已开启私信咨询' : '已关闭私信咨询');
  }),
);

export default router;
