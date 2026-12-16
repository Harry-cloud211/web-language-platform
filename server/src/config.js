import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(ROOT_DIR, '.env') });

export const config = {
  port: Number(process.env.PORT || 3001),
  jwtSecret: process.env.JWT_SECRET || 'langhub-jwt-secret-2026',
  jwtExpires: process.env.JWT_EXPIRES || '7d',
  dbFile: process.env.DB_FILE || path.join(ROOT_DIR, 'data', 'langhub.db'),
  uploadDir: process.env.UPLOAD_DIR || path.join(ROOT_DIR, 'uploads'),
  publicBase: process.env.PUBLIC_BASE || `http://localhost:${Number(process.env.PORT || 3001)}`,
  // 命中敏感词的评论进入人工审核队列
  commentAutoReview: String(process.env.COMMENT_AUTO_REVIEW || 'true') === 'true',
  // AI 助手：可选接入任意 OpenAI 兼容接口，未配置时使用内置语言学习知识引擎
  ai: {
    baseUrl: process.env.AI_BASE_URL || '',
    apiKey: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || '',
  },
};
