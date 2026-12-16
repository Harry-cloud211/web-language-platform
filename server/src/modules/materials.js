import { Router } from 'express';
import { all, one, run } from '../db/index.js';
import { requireAuth, requirePerm } from '../middleware/auth.js';
import { ApiError, asyncHandler, ok } from '../utils/response.js';
import { like, now, pageParams, pageResult, requireFields } from '../utils/helper.js';

const router = Router();
router.use(requireAuth);

const FIELDS = `
  m.id, m.title, m.description, m.type, m.category, m.language, m.file_url, m.file_name, m.link_url,
  m.class_id, m.teacher_id, m.download_count, m.status, m.created_at, m.updated_at,
  u.nickname AS teacher_name, u.avatar AS teacher_avatar,
  c.name AS class_name`;

router.get(
  '/',
  requirePerm('material:view'),
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = pageParams(req.query);
    const where = ["m.status = 'published'"];
    const params = [];
    if (req.query.keyword) {
      where.push('(m.title LIKE ? OR m.description LIKE ?)');
      params.push(like(req.query.keyword), like(req.query.keyword));
    }
    if (req.query.language && req.query.language !== 'all') {
      where.push('m.language = ?');
      params.push(req.query.language);
    }
    if (req.query.type && req.query.type !== 'all') {
      where.push('m.type = ?');
      params.push(req.query.type);
    }
    if (req.query.classId) {
      where.push('m.class_id = ?');
      params.push(Number(req.query.classId));
    }
    if (req.query.mine) {
      where.push('m.teacher_id = ?');
      params.push(req.user.id);
    }
    const whereSql = where.join(' AND ');
    const total = one(`SELECT COUNT(*) c FROM materials m WHERE ${whereSql}`, ...params).c;
    const list = all(
      `SELECT ${FIELDS} FROM materials m JOIN users u ON u.id = m.teacher_id
        LEFT JOIN classes c ON c.id = m.class_id
        WHERE ${whereSql} ORDER BY m.created_at DESC LIMIT ? OFFSET ?`,
      ...params,
      pageSize,
      offset,
    );
    ok(res, pageResult(list.map((m) => ({ ...m, is_owner: m.teacher_id === req.user.id })), Number(total), page, pageSize));
  }),
);

router.post(
  '/',
  requirePerm('material:create'),
  asyncHandler(async (req, res) => {
    const missing = requireFields(req.body, ['title']);
    if (missing.length) throw new ApiError('资料标题不能为空');
    const { title, description = '', type = 'document', category = '', language = '英语', fileUrl = '', fileName = '', linkUrl = '', classId = null } = req.body;
    if (!fileUrl && !linkUrl) throw new ApiError('请上传文件或填写资料链接');
    const created = now();
    const id = run(
      `INSERT INTO materials (title, description, type, category, language, file_url, file_name, link_url, class_id, teacher_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      title,
      description,
      type,
      category,
      language,
      fileUrl,
      fileName,
      linkUrl,
      classId ? Number(classId) : null,
      req.user.id,
      created,
      created,
    ).id;
    ok(res, { id }, '资料发布成功');
  }),
);

router.put(
  '/:id',
  requirePerm('material:update'),
  asyncHandler(async (req, res) => {
    const material = one('SELECT * FROM materials WHERE id = ?', req.params.id);
    if (!material) throw new ApiError('资料不存在', 404);
    if (material.teacher_id !== req.user.id && !req.user.roleCodes.includes('admin')) {
      throw new ApiError('只能编辑自己发布的资料', 403);
    }
    const b = req.body;
    run(
      `UPDATE materials SET title = ?, description = ?, type = ?, category = ?, language = ?, file_url = ?, file_name = ?, link_url = ?, class_id = ?, status = ?, updated_at = ?
        WHERE id = ?`,
      b.title ?? material.title,
      b.description ?? material.description,
      b.type ?? material.type,
      b.category ?? material.category,
      b.language ?? material.language,
      b.fileUrl ?? material.file_url,
      b.fileName ?? material.file_name,
      b.linkUrl ?? material.link_url,
      b.classId === undefined ? material.class_id : b.classId ? Number(b.classId) : null,
      b.status ?? material.status,
      now(),
      material.id,
    );
    ok(res, null, '资料已更新');
  }),
);

router.delete(
  '/:id',
  requirePerm('material:delete'),
  asyncHandler(async (req, res) => {
    const material = one('SELECT * FROM materials WHERE id = ?', req.params.id);
    if (!material) throw new ApiError('资料不存在', 404);
    if (material.teacher_id !== req.user.id && !req.user.roleCodes.includes('admin')) {
      throw new ApiError('只能删除自己发布的资料', 403);
    }
    run('DELETE FROM materials WHERE id = ?', material.id);
    ok(res, null, '资料已删除');
  }),
);

router.post(
  '/:id/download',
  asyncHandler(async (req, res) => {
    const material = one('SELECT * FROM materials WHERE id = ?', req.params.id);
    if (!material) throw new ApiError('资料不存在', 404);
    run('UPDATE materials SET download_count = download_count + 1 WHERE id = ?', material.id);
    ok(res, { url: material.file_url || material.link_url, downloadCount: material.download_count + 1 });
  }),
);

export default router;
