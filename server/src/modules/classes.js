import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { requireAuth, requirePerm } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { now, requireFields } from '../utils/helper.js';

const router = Router();
router.use(requireAuth);

function genCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  } while (one('SELECT id FROM classes WHERE code = ?', code));
  return code;
}

const CLASS_FIELDS = `
  c.id, c.name, c.code, c.description, c.language, c.teacher_id, c.status, c.created_at,
  u.nickname AS teacher_name, u.avatar AS teacher_avatar,
  (SELECT COUNT(*) FROM class_members cm WHERE cm.class_id = c.id) AS member_count,
  (SELECT COUNT(*) FROM materials m WHERE m.class_id = c.id) AS material_count`;

router.get(
  '/',
  requirePerm('class:view'),
  asyncHandler(async (req, res) => {
    const where = ["c.status = 'published'"];
    const params = [];
    if (req.query.mine === 'joined') {
      where.push('EXISTS (SELECT 1 FROM class_members cm WHERE cm.class_id = c.id AND cm.user_id = ?)');
      params.push(req.user.id);
    }
    if (req.query.mine === 'teaching') {
      where.push('c.teacher_id = ?');
      params.push(req.user.id);
    }
    if (req.query.keyword) {
      where.push('(c.name LIKE ? OR c.description LIKE ?)');
      params.push(`%${req.query.keyword}%`, `%${req.query.keyword}%`);
    }
    const list = all(
      `SELECT ${CLASS_FIELDS}, EXISTS (SELECT 1 FROM class_members cm WHERE cm.class_id = c.id AND cm.user_id = ?) AS joined
         FROM classes c JOIN users u ON u.id = c.teacher_id
        WHERE ${where.join(' AND ')} ORDER BY c.created_at DESC`,
      req.user.id,
      ...params,
    );
    ok(res, list.map((c) => ({ ...c, joined: !!c.joined })));
  }),
);

router.get(
  '/:id',
  requirePerm('class:view'),
  asyncHandler(async (req, res) => {
    const cls = one(
      `SELECT ${CLASS_FIELDS}, EXISTS (SELECT 1 FROM class_members cm WHERE cm.class_id = c.id AND cm.user_id = ?) AS joined
         FROM classes c JOIN users u ON u.id = c.teacher_id WHERE c.id = ?`,
      req.user.id,
      req.params.id,
    );
    if (!cls) throw new ApiError('班级不存在', 404);
    const members = all(
      `SELECT u.id, u.nickname, u.username, u.avatar, u.language, u.level, cm.joined_at
         FROM class_members cm JOIN users u ON u.id = cm.user_id WHERE cm.class_id = ? ORDER BY cm.joined_at`,
      cls.id,
    );
    const materials = all(
      `SELECT id, title, type, file_name, link_url, file_url, created_at FROM materials
        WHERE class_id = ? AND status = 'published' ORDER BY created_at DESC`,
      cls.id,
    );
    ok(res, { ...cls, joined: !!cls.joined, members, materials });
  }),
);

router.post(
  '/',
  requirePerm('class:manage'),
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['name']);
    if (missing.length) throw new ApiError('班级名称不能为空');
    const { name, description = '', language = '英语' } = req.body;
    const code = genCode();
    const id = run(
      'INSERT INTO classes (name, code, description, language, teacher_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      name,
      code,
      description,
      language,
      req.user.id,
      now(),
    ).id;
    ok(res, { id, code }, '班级创建成功，邀请码已生成');
  }),
);

router.put(
  '/:id',
  requirePerm('class:manage'),
  asyncHandler(async (req, res) => {
    const cls = one('SELECT * FROM classes WHERE id = ?', req.params.id);
    if (!cls) throw new ApiError('班级不存在', 404);
    if (cls.teacher_id !== req.user.id && !req.user.roleCodes.includes('admin')) {
      throw new ApiError('只能管理自己创建的班级', 403);
    }
    const b = req.body;
    run(
      'UPDATE classes SET name = ?, description = ?, language = ?, status = ? WHERE id = ?',
      b.name ?? cls.name,
      b.description ?? cls.description,
      b.language ?? cls.language,
      b.status ?? cls.status,
      cls.id,
    );
    ok(res, null, '班级信息已更新');
  }),
);

router.delete(
  '/:id',
  requirePerm('class:manage'),
  asyncHandler(async (req, res) => {
    const cls = one('SELECT * FROM classes WHERE id = ?', req.params.id);
    if (!cls) throw new ApiError('班级不存在', 404);
    if (cls.teacher_id !== req.user.id && !req.user.roleCodes.includes('admin')) {
      throw new ApiError('只能删除自己创建的班级', 403);
    }
    run('DELETE FROM class_members WHERE class_id = ?', cls.id);
    run('UPDATE materials SET class_id = NULL WHERE class_id = ?', cls.id);
    run('DELETE FROM classes WHERE id = ?', cls.id);
    ok(res, null, '班级已解散');
  }),
);

/** 学生通过邀请码加入班级 */
router.post(
  '/join',
  asyncHandler(async (req, res) => {
    const code = String(req.body.code || '').trim().toUpperCase();
    if (!code) throw new ApiError('请输入班级邀请码');
    const cls = one('SELECT * FROM classes WHERE code = ?', code);
    if (!cls) throw new ApiError('邀请码不正确');
    if (cls.status !== 'published') throw new ApiError('该班级已关闭加入');
    if (one('SELECT 1 x FROM class_members WHERE class_id = ? AND user_id = ?', cls.id, req.user.id)) {
      throw new ApiError('你已在该班级中');
    }
    run('INSERT INTO class_members (class_id, user_id, joined_at) VALUES (?, ?, ?)', cls.id, req.user.id, now());
    run(
      `INSERT INTO notifications (user_id, type, title, content, link, created_at) VALUES (?, 'class', ?, ?, ?, ?)`,
      cls.teacher_id,
      '有新同学加入班级',
      `${req.user.nickname} 加入了班级《${cls.name}》`,
      `/classes/${cls.id}`,
      now(),
    );
    ok(res, { classId: cls.id }, '加入班级成功');
  }),
);

router.delete(
  '/:id/members/:userId',
  requirePerm('class:manage'),
  asyncHandler(async (req, res) => {
    const cls = one('SELECT * FROM classes WHERE id = ?', req.params.id);
    if (!cls) throw new ApiError('班级不存在', 404);
    if (cls.teacher_id !== req.user.id && !req.user.roleCodes.includes('admin')) {
      throw new ApiError('无权管理该班级', 403);
    }
    run('DELETE FROM class_members WHERE class_id = ? AND user_id = ?', cls.id, req.params.userId);
    ok(res, null, '已移出班级');
  }),
);

export default router;
