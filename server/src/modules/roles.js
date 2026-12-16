import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { requireAuth, requirePerm } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { now, requireFields } from '../utils/helper.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/permissions',
  requirePerm('perm:list', 'role:list'),
  asyncHandler(async (req, res) => {
    const list = all('SELECT id, code, name, module, type, sort FROM permissions ORDER BY sort, id');
    const modules = [];
    list.forEach((p) => {
      let group = modules.find((m) => m.module === p.module);
      if (!group) {
        group = { module: p.module, items: [] };
        modules.push(group);
      }
      group.items.push(p);
    });
    ok(res, { list, modules });
  }),
);

router.get(
  '/',
  requirePerm('role:list'),
  asyncHandler(async (req, res) => {
    const roles = all('SELECT id, code, name, description, built_in, created_at FROM roles ORDER BY id');
    const data = roles.map((role) => {
      const codes = all(
        `SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?`,
        role.id,
      ).map((r) => r.code);
      const userCount = one('SELECT COUNT(*) c FROM user_roles WHERE role_id = ?', role.id).c;
      return { ...role, built_in: Number(role.built_in), permissionCodes: codes, userCount: Number(userCount) };
    });
    ok(res, data);
  }),
);

router.post(
  '/',
  requirePerm('role:assign'),
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['code', 'name']);
    if (missing.length) throw new ApiError('角色标识和名称不能为空');
    const { code, name, description = '', permissionCodes = [] } = req.body;
    if (!/^[a-z][a-z0-9_]{1,19}$/.test(code)) throw new ApiError('角色标识需为小写字母开头的2-20位字符');
    if (one('SELECT id FROM roles WHERE code = ?', code)) throw new ApiError('角色标识已存在');
    const id = run(
      'INSERT INTO roles (code, name, description, built_in, created_at) VALUES (?, ?, ?, 0, ?)',
      code,
      name,
      description,
      now(),
    ).id;
    syncPermissions(id, permissionCodes);
    ok(res, { id }, '角色创建成功');
  }),
);

function syncPermissions(roleId, codes = []) {
  run('DELETE FROM role_permissions WHERE role_id = ?', roleId);
  if (!codes.length) return;
  const rows = all(`SELECT id, code FROM permissions WHERE code IN (${codes.map(() => '?').join(',')})`, ...codes);
  rows.forEach((p) => run('INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)', roleId, p.id));
}

router.put(
  '/:id',
  requirePerm('role:assign'),
  asyncHandler(async (req, res) => {
    const role = one('SELECT * FROM roles WHERE id = ?', req.params.id);
    if (!role) throw new ApiError('角色不存在', 404);
    const { name, description } = req.body;
    if (name) run('UPDATE roles SET name = ?, description = ? WHERE id = ?', name, description ?? role.description, role.id);
    ok(res, null, '角色已更新');
  }),
);

router.put(
  '/:id/permissions',
  requirePerm('role:assign'),
  asyncHandler(async (req, res) => {
    const role = one('SELECT * FROM roles WHERE id = ?', req.params.id);
    if (!role) throw new ApiError('角色不存在', 404);
    if (role.code === 'admin') throw new ApiError('管理员角色默认拥有全部权限，无需修改');
    syncPermissions(role.id, req.body.permissionCodes || []);
    ok(res, null, '权限分配成功');
  }),
);

router.delete(
  '/:id',
  requirePerm('role:assign'),
  asyncHandler(async (req, res) => {
    const role = one('SELECT * FROM roles WHERE id = ?', req.params.id);
    if (!role) throw new ApiError('角色不存在', 404);
    if (role.built_in) throw new ApiError('系统内置角色不允许删除');
    const used = one('SELECT COUNT(*) c FROM user_roles WHERE role_id = ?', role.id).c;
    if (used) throw new ApiError('该角色下仍有用户，无法删除');
    run('DELETE FROM role_permissions WHERE role_id = ?', role.id);
    run('DELETE FROM roles WHERE id = ?', role.id);
    ok(res, null, '角色已删除');
  }),
);

export default router;
