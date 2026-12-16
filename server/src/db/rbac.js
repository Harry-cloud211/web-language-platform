/** 权限点与角色默认权限（RBAC 核心配置） */

export const ROLES = [
  { code: 'admin', name: '管理员', description: '平台最高权限，负责用户、权限、内容审核与数据统计' },
  { code: 'teacher', name: '教师', description: '发布学习资料、答疑、接收学生私信咨询、管理班级' },
  { code: 'student', name: '学生', description: '发布学习交流帖子、评论点赞收藏、加入班级、使用AI助手' },
];

export const PERMISSIONS = [
  // 概览与统计
  { code: 'dashboard:view', name: '数据概览', module: '概览', type: 'menu', sort: 10 },
  { code: 'stats:view', name: '统计图表', module: '概览', type: 'menu', sort: 11 },
  // 用户与权限
  { code: 'user:list', name: '查看用户', module: '用户与权限', type: 'menu', sort: 20 },
  { code: 'user:create', name: '新增用户', module: '用户与权限', type: 'action', sort: 21 },
  { code: 'user:update', name: '编辑用户', module: '用户与权限', type: 'action', sort: 22 },
  { code: 'user:delete', name: '删除用户', module: '用户与权限', type: 'action', sort: 23 },
  { code: 'user:assign', name: '分配角色', module: '用户与权限', type: 'action', sort: 24 },
  { code: 'role:list', name: '角色管理', module: '用户与权限', type: 'menu', sort: 25 },
  { code: 'role:assign', name: '分配权限', module: '用户与权限', type: 'action', sort: 26 },
  { code: 'perm:list', name: '查看权限点', module: '用户与权限', type: 'menu', sort: 27 },
  // 内容
  { code: 'post:create', name: '发布帖子', module: '内容管理', type: 'action', sort: 30 },
  { code: 'post:audit', name: '帖子审核', module: '内容管理', type: 'action', sort: 31 },
  { code: 'post:manage', name: '帖子管理', module: '内容管理', type: 'menu', sort: 32 },
  { code: 'comment:create', name: '发表评论', module: '内容管理', type: 'action', sort: 33 },
  { code: 'comment:audit', name: '评论审核', module: '内容管理', type: 'menu', sort: 34 },
  { code: 'comment:delete', name: '删除评论', module: '内容管理', type: 'action', sort: 35 },
  { code: 'tag:manage', name: '标签管理', module: '内容管理', type: 'menu', sort: 36 },
  // 教学
  { code: 'material:view', name: '查看学习资料', module: '教学', type: 'menu', sort: 40 },
  { code: 'material:create', name: '发布学习资料', module: '教学', type: 'action', sort: 41 },
  { code: 'material:update', name: '编辑学习资料', module: '教学', type: 'action', sort: 42 },
  { code: 'material:delete', name: '删除学习资料', module: '教学', type: 'action', sort: 43 },
  { code: 'class:view', name: '查看班级', module: '教学', type: 'menu', sort: 44 },
  { code: 'class:manage', name: '班级管理', module: '教学', type: 'action', sort: 45 },
  { code: 'message:send', name: '发送私信', module: '教学', type: 'action', sort: 46 },
  { code: 'message:consult', name: '接收学生咨询', module: '教学', type: 'menu', sort: 47 },
  // 公告
  { code: 'announcement:view', name: '查看公告', module: '公告', type: 'menu', sort: 50 },
  { code: 'announcement:manage', name: '公告管理', module: '公告', type: 'menu', sort: 51 },
  // AI
  { code: 'ai:use', name: 'AI学习助手', module: 'AI', type: 'menu', sort: 60 },
];

export const ROLE_PERMISSIONS = {
  admin: PERMISSIONS.map((p) => p.code),
  teacher: [
    'dashboard:view',
    'post:create',
    'comment:create',
    'comment:delete',
    'material:view',
    'material:create',
    'material:update',
    'material:delete',
    'class:view',
    'class:manage',
    'message:send',
    'message:consult',
    'announcement:view',
    'ai:use',
  ],
  student: [
    'dashboard:view',
    'post:create',
    'comment:create',
    'material:view',
    'class:view',
    'message:send',
    'announcement:view',
    'ai:use',
  ],
};
