import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { checkPassword, hashPassword, signToken } from '../utils/auth.js';
import { loadUser } from '../middleware/auth.js';
import { now, requireFields } from '../utils/helper.js';

const router = Router();

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['username', 'password']);
    if (missing.length) throw new ApiError('请输入用户名和密码');
    const { username, password } = req.body;
    const row = one('SELECT * FROM users WHERE username = ?', String(username).trim());
    if (!row || !checkPassword(String(password), row.password)) throw new ApiError('用户名或密码错误');
    if (row.status !== 1) throw new ApiError('账号已被禁用，请联系管理员', 403);
    run('UPDATE users SET last_login_at = ? WHERE id = ?', now(), row.id);
    const user = loadUser(row.id);
    ok(res, { token: signToken(row), user }, '登录成功');
  }),
);

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['username', 'password', 'nickname']);
    if (missing.length) throw new ApiError('用户名、密码、昵称不能为空');
    const { username, password, nickname, email = '', language = '英语' } = req.body;
    if (!/^[a-zA-Z0-9_]{4,20}$/.test(username)) throw new ApiError('用户名需为4-20位字母、数字或下划线');
    if (String(password).length < 6) throw new ApiError('密码至少6位');
    if (one('SELECT id FROM users WHERE username = ?', username)) throw new ApiError('用户名已被占用');
    const created = now();
    const id = run(
      `INSERT INTO users (username, password, nickname, email, language, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      username,
      hashPassword(String(password)),
      nickname,
      email,
      language,
      created,
      created,
    ).id;
    const studentRole = one(`SELECT id FROM roles WHERE code = 'student'`);
    run('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', id, studentRole.id);
    run(
      `INSERT INTO notifications (user_id, type, title, content, created_at) VALUES (?, 'system', ?, ?, ?)`,
      id,
      '欢迎加入外语学习交流平台',
      '登录后完善个人资料，选择你感兴趣的语种，就能获得更精准的学习内容推荐。',
      created,
    );
    const user = loadUser(id);
    ok(res, { token: signToken({ id, username }), user }, '注册成功');
  }),
);

router.get('/profile', requireAuth, (req, res) => {
  const unread = one('SELECT COUNT(*) c FROM notifications WHERE user_id = ? AND is_read = 0', req.user.id).c;
  const msgUnread = one('SELECT COUNT(*) c FROM messages WHERE to_id = ? AND is_read = 0', req.user.id).c;
  ok(res, { user: req.user, unread: { notifications: Number(unread), messages: Number(msgUnread) } });
});

router.put(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const allow = ['nickname', 'email', 'phone', 'avatar', 'bio', 'gender', 'language', 'level', 'accept_consult', 'consult_intro'];
    const fields = [];
    const params = [];
    allow.forEach((key) => {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        params.push(key === 'accept_consult' ? Number(req.body[key]) ? 1 : 0 : req.body[key]);
      }
    });
    if (!fields.length) throw new ApiError('没有需要更新的内容');
    fields.push('updated_at = ?');
    params.push(now(), req.user.id);
    run(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, ...params);
    ok(res, loadUser(req.user.id), '资料已更新');
  }),
);

router.put(
  '/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) throw new ApiError('请填写原密码和新密码');
    if (String(newPassword).length < 6) throw new ApiError('新密码至少6位');
    const row = one('SELECT password FROM users WHERE id = ?', req.user.id);
    if (!checkPassword(String(oldPassword), row.password)) throw new ApiError('原密码不正确');
    run('UPDATE users SET password = ?, updated_at = ? WHERE id = ?', hashPassword(String(newPassword)), now(), req.user.id);
    ok(res, null, '密码修改成功');
  }),
);

/** 可咨询的教师列表（学生发起私信时选择） */
router.get(
  '/teachers',
  requireAuth,
  asyncHandler(async (req, res) => {
    const keyword = `%${String(req.query.keyword || '').trim()}%`;
    const list = all(
      `SELECT u.id, u.nickname, u.avatar, u.bio, u.language, u.consult_intro, u.accept_consult,
              (SELECT COUNT(*) FROM materials m WHERE m.teacher_id = u.id) AS material_count,
              (SELECT COUNT(*) FROM classes c WHERE c.teacher_id = u.id) AS class_count
         FROM users u
         JOIN user_roles ur ON ur.user_id = u.id
         JOIN roles r ON r.id = ur.role_id
        WHERE r.code = 'teacher' AND u.status = 1 AND (u.nickname LIKE ? OR u.language LIKE ?)
        ORDER BY u.accept_consult DESC, u.id`,
      keyword,
      keyword,
    );
    ok(res, list);
  }),
);

export default router;
