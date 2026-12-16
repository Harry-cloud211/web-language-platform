/** 统一响应结构：{ code, message, data } */
export function ok(res, data = null, message = 'success') {
  return res.json({ code: 0, message, data });
}

export function fail(res, message = '请求失败', code = 400, httpStatus = 200) {
  return res.status(httpStatus).json({ code, message, data: null });
}

export class ApiError extends Error {
  constructor(message, code = 400, httpStatus = 200) {
    super(message);
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
