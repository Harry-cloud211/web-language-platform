import { ApiError } from '../utils/response.js';

export function notFound(req, res) {
  res.status(404).json({ code: 404, message: `接口不存在: ${req.method} ${req.path}`, data: null });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.httpStatus || 200).json({ code: err.code || 400, message: err.message, data: null });
  }
  if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE' || /UNIQUE constraint failed/.test(err?.message || '')) {
    return res.json({ code: 400, message: '数据已存在，请勿重复提交', data: null });
  }
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.json({ code: 400, message: '文件过大，请压缩后重试', data: null });
  }
  console.error('[server error]', err);
  res.status(500).json({ code: 500, message: err?.message || '服务器内部错误', data: null });
}
