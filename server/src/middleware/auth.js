import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { all, one } from '../db/index.js';
import { ApiError } from '../utils/response.js';

export function loadUser(id) {
  const user = one(
    `SELECT id, username, nickname, email, phone, avatar, bio, gender, language, level,
            accept_consult, consult_intro, status, last_login_at, created_at
       FROM users WHERE id = ?`,
    id,
  );
  if (!user) return null;
  const roles = all(
    `SELECT r.id, r.code, r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? ORDER BY r.id`,
    id,
  );
  const permissions = all(
    `SELECT DISTINCT p.code FROM user_roles ur
       JOIN role_permissions rp ON rp.role_id = ur.role_id
       JOIN permissions p ON p.id = rp.permission_id
      WHERE ur.user_id = ?`,
    id,
  ).map((r) => r.code);
  return {
    ...user,
    accept_consult: Number(user.accept_consult),
    roles,
    roleCodes: roles.map((r) => r.code),
    primaryRole: roles[0]?.code || 'student',
    permissions,
  };
}

export function parseToken(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.query.token || '';
  if (!token) return null;
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch {
    return null;
  }
}

/** 必须登录 */
export function requireAuth(req, res, next) {
  const payload = parseToken(req);
  if (!payload) return next(new ApiError('请先登录', 401, 401));
  const user = loadUser(payload.id);
  if (!user) return next(new ApiError('账号不存在', 401, 401));
  if (user.status !== 1) return next(new ApiError('账号已被禁用，请联系管理员', 403, 403));
  req.user = user;
  next();
}

/** 可选登录：公开接口中识别当前用户（点赞/收藏状态、浏览记录） */
export function optionalAuth(req, res, next) {
  const payload = parseToken(req);
  if (payload) {
    const user = loadUser(payload.id);
    if (user && user.status === 1) req.user = user;
  }
  next();
}

/** 权限校验：拥有任一权限即可通过 */
export function requirePerm(...codes) {
  return (req, res, next) => {
    const user = req.user;
    if (!user) return next(new ApiError('请先登录', 401, 401));
    if (user.roleCodes.includes('admin')) return next();
    const allowed = codes.some((c) => user.permissions.includes(c));
    if (!allowed) return next(new ApiError('无操作权限', 403, 403));
    next();
  };
}

/** 角色校验 */
export function requireRole(...codes) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError('请先登录', 401, 401));
    const allowed = codes.some((c) => req.user.roleCodes.includes(c));
    if (!allowed) return next(new ApiError('无操作权限', 403, 403));
    next();
  };
}
