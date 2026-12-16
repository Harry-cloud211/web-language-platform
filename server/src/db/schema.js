/**
 * 数据库结构（SQLite）
 * 说明：SQLite 语法与 MySQL 高度接近，字段设计遵循第三范式，
 * 若答辩需要改用 MySQL，只需替换自增主键写法与 datetime 默认值。
 */
export const SCHEMA_SQL = `
-- ============ RBAC 权限模型 ============
CREATE TABLE IF NOT EXISTS roles (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  description   TEXT DEFAULT '',
  built_in      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS permissions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  module        TEXT NOT NULL,
  type          TEXT NOT NULL DEFAULT 'action',
  sort          INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id       INTEGER NOT NULL,
  permission_id INTEGER NOT NULL,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  username       TEXT NOT NULL UNIQUE,
  password       TEXT NOT NULL,
  nickname       TEXT NOT NULL,
  email          TEXT DEFAULT '',
  phone          TEXT DEFAULT '',
  avatar         TEXT DEFAULT '',
  bio            TEXT DEFAULT '',
  gender         TEXT DEFAULT 'unknown',
  language       TEXT DEFAULT '英语',
  level          TEXT DEFAULT '初级',
  accept_consult INTEGER NOT NULL DEFAULT 0,
  consult_intro  TEXT DEFAULT '',
  status         INTEGER NOT NULL DEFAULT 1,
  last_login_at  TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id       INTEGER NOT NULL,
  role_id       INTEGER NOT NULL,
  PRIMARY KEY (user_id, role_id)
);

-- ============ 内容标签 ============
CREATE TABLE IF NOT EXISTS tags (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL UNIQUE,
  color         TEXT DEFAULT '#409eff',
  description   TEXT DEFAULT '',
  post_count    INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

-- ============ 交流帖子 ============
CREATE TABLE IF NOT EXISTS posts (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  title          TEXT NOT NULL,
  content        TEXT NOT NULL,
  summary        TEXT DEFAULT '',
  cover          TEXT DEFAULT '',
  author_id      INTEGER NOT NULL,
  language       TEXT DEFAULT '英语',
  category       TEXT DEFAULT 'discussion',
  status         TEXT NOT NULL DEFAULT 'published',
  is_top         INTEGER NOT NULL DEFAULT 0,
  is_featured    INTEGER NOT NULL DEFAULT 0,
  view_count     INTEGER NOT NULL DEFAULT 0,
  like_count     INTEGER NOT NULL DEFAULT 0,
  comment_count  INTEGER NOT NULL DEFAULT 0,
  favorite_count INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS post_tags (
  post_id       INTEGER NOT NULL,
  tag_id        INTEGER NOT NULL,
  PRIMARY KEY (post_id, tag_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id       INTEGER NOT NULL,
  user_id       INTEGER NOT NULL,
  parent_id     INTEGER,
  content       TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'approved',
  like_count    INTEGER NOT NULL DEFAULT 0,
  audit_remark  TEXT DEFAULT '',
  audited_by    INTEGER,
  audited_at    TEXT,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS post_likes (
  user_id       INTEGER NOT NULL,
  post_id       INTEGER NOT NULL,
  created_at    TEXT NOT NULL,
  PRIMARY KEY (user_id, post_id)
);

CREATE TABLE IF NOT EXISTS comment_likes (
  user_id       INTEGER NOT NULL,
  comment_id    INTEGER NOT NULL,
  PRIMARY KEY (user_id, comment_id)
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id       INTEGER NOT NULL,
  post_id       INTEGER NOT NULL,
  created_at    TEXT NOT NULL,
  PRIMARY KEY (user_id, post_id)
);

CREATE TABLE IF NOT EXISTS post_views (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id       INTEGER NOT NULL,
  user_id       INTEGER,
  ip            TEXT DEFAULT '',
  created_at    TEXT NOT NULL
);

-- ============ 教学：资料与班级 ============
CREATE TABLE IF NOT EXISTS materials (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  title          TEXT NOT NULL,
  description    TEXT DEFAULT '',
  type           TEXT NOT NULL DEFAULT 'document',
  category       TEXT DEFAULT '',
  language       TEXT DEFAULT '英语',
  file_url       TEXT DEFAULT '',
  file_name      TEXT DEFAULT '',
  link_url       TEXT DEFAULT '',
  class_id       INTEGER,
  teacher_id     INTEGER NOT NULL,
  download_count INTEGER NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'published',
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS classes (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  code          TEXT NOT NULL UNIQUE,
  description   TEXT DEFAULT '',
  language      TEXT DEFAULT '英语',
  teacher_id    INTEGER NOT NULL,
  status        TEXT NOT NULL DEFAULT 'published',
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS class_members (
  class_id      INTEGER NOT NULL,
  user_id       INTEGER NOT NULL,
  joined_at     TEXT NOT NULL,
  PRIMARY KEY (class_id, user_id)
);

-- ============ 私信与通知 ============
CREATE TABLE IF NOT EXISTS messages (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  from_id       INTEGER NOT NULL,
  to_id         INTEGER NOT NULL,
  content       TEXT NOT NULL,
  is_read       INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL,
  type          TEXT NOT NULL DEFAULT 'system',
  title         TEXT NOT NULL,
  content       TEXT DEFAULT '',
  link          TEXT DEFAULT '',
  is_read       INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

-- ============ 公告 ============
CREATE TABLE IF NOT EXISTS announcements (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  title         TEXT NOT NULL,
  content       TEXT NOT NULL,
  summary       TEXT DEFAULT '',
  author_id     INTEGER NOT NULL,
  status        TEXT NOT NULL DEFAULT 'draft',
  is_top        INTEGER NOT NULL DEFAULT 0,
  view_count    INTEGER NOT NULL DEFAULT 0,
  published_at  TEXT,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

-- ============ AI 学习助手 ============
CREATE TABLE IF NOT EXISTS ai_conversations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL,
  title         TEXT NOT NULL DEFAULT '新的对话',
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_messages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL,
  role            TEXT NOT NULL,
  content         TEXT NOT NULL,
  created_at      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status, created_at);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id, status);
CREATE INDEX IF NOT EXISTS idx_views_post ON post_views(post_id);
CREATE INDEX IF NOT EXISTS idx_views_date ON post_views(created_at);
CREATE INDEX IF NOT EXISTS idx_messages_to ON messages(to_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conv ON ai_messages(conversation_id);
`;
