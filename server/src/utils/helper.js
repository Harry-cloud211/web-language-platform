const pad = (n) => String(n).padStart(2, '0');

/** 本地时间字符串 YYYY-MM-DD HH:mm:ss，与 SQLite datetime('now','localtime') 保持一致 */
export function now(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function dateOnly(offsetDays = 0) {
  return now(offsetDays).slice(0, 10);
}

/** 解析分页参数 */
export function pageParams(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 10));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function pageResult(list, total, page, pageSize) {
  return { list, total, page, pageSize, pages: Math.ceil(total / pageSize) || 1 };
}

/** 富文本转纯文本摘要 */
export function toSummary(html = '', len = 120) {
  const text = String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > len ? `${text.slice(0, len)}…` : text;
}

/** 校验必填字符串 */
export function requireFields(body, fields) {
  const missing = fields.filter((f) => {
    const v = body?.[f];
    return v === undefined || v === null || String(v).trim() === '';
  });
  return missing;
}

export function like(value) {
  return `%${String(value ?? '').trim()}%`;
}
