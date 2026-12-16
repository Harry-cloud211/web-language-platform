import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { requireAuth, requirePerm } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { hashPassword } from '../utils/auth.js';
import { like, now, pageParams, pageResult, requireFields } from '../utils/helper.js';

const router = Router();
router.use(requireAuth);

const USER_SELECT = `
  SELECT u.id, u.username, u.nickname, u.email, u.phone, u.avatar, u.bio, u.gender, u.language, u.level,
         u.accept_consult, u.consult_intro, u.status, u.last_login_at, u.created_at,
         (SELECT GROUP_CONCAT(r.code, ',') FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id) AS role_codes,
         (SELECT GROUP_CONCAT(r.name, '、') FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id) AS role_names,
         (SELECT COUNT(*) FROM posts p WHERE p.author_id = u.id AND p.status = 'published') AS post_count
    FROM users u`;
const ROLE_ORDER = `
  LEFT JOIN user_roles ur2 ON ur2.user_id = u.id
  LEFT JOIN roles r2 ON r2.id = ur2.role_id`;

function setRoles(userId, roleCodes = []) {
  const roles = roleCodes.length
    ? all(`SELECT id, code FROM roles WHERE code IN (${roleCodes.map(() => '?').join(',')})`, ...roleCodes)
    : [];
  if (roleCodes.length && roles.length !== roleCodes.length) throw new ApiError('包含不存在的角色');
  if (!roles.length) throw new ApiError('请至少为用户分配一个角色');
  run('DELETE FROM user_roles WHERE user_id = ?', userId);
  roles.forEach((r) => run('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', userId, r.id));
}

router.get(
  '/',
  requirePerm('user:list'),
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = pageParams(req.query);
    const where = ['1 = 1'];
    const params = [];
    if (req.query.keyword) {
      where.push('(u.username LIKE ? OR u.nickname LIKE ? OR u.email LIKE ?)');
      params.push(like(req.query.keyword), like(req.query.keyword), like(req.query.keyword));
    }
    if (req.query.role) {
      where.push('EXISTS (SELECT 1 FROM user_roles x JOIN roles r ON r.id = x.role_id WHERE x.user_id = u.id AND r.code = ?)');
      params.push(req.query.role);
    }
    if (req.query.status !== undefined && req.query.status !== '') {
      where.push('u.status = ?');
      params.push(Number(req.query.status));
    }
    const whereSql = where.join(' AND ');
    const total = one(
      `SELECT COUNT(DISTINCT u.id) c FROM users u ${ROLE_ORDER} WHERE ${whereSql}`,
      ...params,
    ).c;
    const list = all(
      `${USER_SELECT} WHERE ${whereSql} ORDER BY u.id DESC LIMIT ? OFFSET ?`,
      ...params,
      pageSize,
      offset,
    );
    ok(res, pageResult(list.map((u) => ({ ...u, accept_consult: Number(u.accept_consult) })), Number(total), page, pageSize));
  }),
);

router.get(
  '/:id',
  requirePerm('user:list'),
  asyncHandler(async (req, res) => {
    const user = one(`${USER_SELECT} WHERE u.id = ?`, req.params.id);
    if (!user) throw new ApiError('用户不存在', 404);
    ok(res, user);
  }),
);

router.post(
  '/',
  requirePerm('user:create'),
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['username', 'nickname', 'roleCode']);
    if (missing.length) throw new ApiError('用户名、昵称、角色不能为空');
    const { username, nickname, roleCode, password = '123456', email = '', phone = '', language = '英语', level = '初级' } = req.body;
    if (!/^[a-zA-Z0-9_]{4,20}$/.test(username)) throw new ApiError('用户名需为4-20位字母、数字或下划线');
    if (one('SELECT id FROM users WHERE username = ?', username)) throw new ApiError('用户名已存在');
    const created = now();
    const id = run(
      `INSERT INTO users (username, password, nickname, email, phone, language, level, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      username,
      hashPassword(String(password)),
      nickname,
      email,
      phone,
      language,
      level,
      created,
      created,
    ).id;
    setRoles(id, [roleCode]);
    ok(res, one(`${USER_SELECT} WHERE u.id = ?`, id), '用户创建成功');
  }),
);

router.put(
  '/:id',
  requirePerm('user:update'),
  asyncHandler(async (req, res) => {
    const target = one('SELECT * FROM users WHERE id = ?', req.params.id);
    if (!target) throw new ApiError('用户不存在', 404);
    const allow = ['nickname', 'email', 'phone', 'language', 'level', 'bio', 'gender', 'accept_consult', 'consult_intro'];
    const fields = [];
    const params = [];
    allow.forEach((key) => {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        params.push(key === 'accept_consult' ? (Number(req.body[key]) ? 1 : 0) : req.body[key]);
      }
    });
    if (fields.length) {
      fields.push('updated_at = ?');
      params.push(now(), req.params.id);
      run(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, ...params);
    }
    if (req.body.roleCode) {
      if (Number(req.params.id) === req.user.id && req.body.roleCode !== 'admin') {
        throw new ApiError('不能修改自己的管理员角色');
      }
      setRoles(req.params.id, [req.body.roleCode]);
    }
    ok(res, one(`${USER_SELECT} WHERE u.id = ?`, req.params.id), '用户信息已更新');
  }),
);

router.put(
  '/:id/roles',
  requirePerm('user:assign'),
  asyncHandler(async (req, res) => {
    if (Number(req.params.id) === req.user.id) throw new ApiError('不能修改自己的角色');
    setRoles(req.params.id, req.body.roleCodes || []);
    ok(res, one(`${USER_SELECT} WHERE u.id = ?`, req.params.id), '角色已更新');
  }),
);

router.put(
  '/:id/status',
  requirePerm('user:update'),
  asyncHandler(async (req, res) => {
    if (Number(req.params.id) === req.user.id) throw new ApiError('不能禁用当前登录的账号');
    const status = Number(req.body.status) ? 1 : 0;
    run('UPDATE users SET status = ?, updated_at = ? WHERE id = ?', status, now(), req.params.id);
    ok(res, null, status ? '账号已启用' : '账号已禁用');
  }),
);

router.put(
  '/:id/reset-password',
  requirePerm('user:update'),
  asyncHandler(async (req, res) => {
    const password = String(req.body.password || '123456');
    if (password.length < 6) throw new ApiError('密码至少6位');
    run('UPDATE users SET password = ?, updated_at = ? WHERE id = ?', hashPassword(password), now(), req.params.id);
    ok(res, null, `密码已重置为 ${password}`);
  }),
);

router.delete(
  '/:id',
  requirePerm('user:delete'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (id === req.user.id) throw new ApiError('不能删除当前登录的账号');
    const target = one(
      `SELECT u.id, (SELECT GROUP_CONCAT(r.code) FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id) codes
         FROM users u WHERE u.id = ?`,
      id,
    );
    if (!target) throw new ApiError('用户不存在', 404);
    if ((target.codes || '').includes('admin')) throw new ApiError('管理员账号不允许删除');
    run('DELETE FROM user_roles WHERE user_id = ?', id);
    run('DELETE FROM class_members WHERE user_id = ?', id);
    run('DELETE FROM posts WHERE author_id = ?', id);
    run('DELETE FROM users WHERE id = ?', id);
    ok(res, null, '用户已删除');
  }),
);

export default router;
