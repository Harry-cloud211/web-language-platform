export const CATEGORIES = [
  { value: 'discussion', label: '交流讨论', color: '#409eff', icon: 'ChatDotRound' },
  { value: 'question', label: '学习提问', color: '#e6a23c', icon: 'QuestionFilled' },
  { value: 'experience', label: '经验分享', color: '#67c23a', icon: 'Sugar' },
  { value: 'resource', label: '资源推荐', color: '#8b5cf6', icon: 'Files' },
];

export const categoryOf = (value) => CATEGORIES.find((c) => c.value === value) || CATEGORIES[0];

export const LANGUAGES = ['英语', '日语', '韩语', '法语', '德语', '西班牙语', '俄语', '其他'];

export const LEVELS = ['初级', '中级', '高级'];

export const MATERIAL_TYPES = [
  { value: 'document', label: '文档讲义', icon: 'Document' },
  { value: 'video', label: '视频课程', icon: 'VideoCamera' },
  { value: 'link', label: '外部链接', icon: 'Link' },
  { value: 'exercise', label: '练习题目', icon: 'EditPen' },
];

export const materialTypeOf = (v) => MATERIAL_TYPES.find((t) => t.value === v) || MATERIAL_TYPES[0];

export const ROLES = [
  { value: 'admin', label: '管理员', color: 'danger' },
  { value: 'teacher', label: '教师', color: 'warning' },
  { value: 'student', label: '学生', color: 'primary' },
];

export const roleOf = (code) => ROLES.find((r) => r.value === code);

export function timeAgo(input) {
  if (!input) return '';
  const time = new Date(String(input).replace(' ', 'T')).getTime();
  if (Number.isNaN(time)) return input;
  const diff = Date.now() - time;
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 86400000 * 7) return `${Math.floor(diff / 86400000)} 天前`;
  return String(input).slice(0, 10);
}

export function formatDateTime(input) {
  if (!input) return '';
  return String(input).slice(0, 16);
}

export function formatNumber(n) {
  const num = Number(n || 0);
  if (num >= 10000) return `${(num / 10000).toFixed(1)}w`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return String(num);
}

export function initials(name = '') {
  return String(name).trim().slice(0, 1).toUpperCase() || 'U';
}

const AVATAR_COLORS = ['#4f46e5', '#0d9488', '#ea580c', '#7c3aed', '#2563eb', '#db2777', '#16a34a'];
export function avatarColor(name = '') {
  let sum = 0;
  for (const ch of String(name)) sum += ch.charCodeAt(0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

export function plainText(html = '', len = 160) {
  const text = String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length > len ? `${text.slice(0, len)}…` : text;
}
