import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { config, ROOT_DIR } from './config.js';
import { errorHandler, notFound } from './middleware/error.js';
import authRoutes from './modules/auth.js';
import userRoutes from './modules/users.js';
import roleRoutes from './modules/roles.js';
import tagRoutes from './modules/tags.js';
import postRoutes from './modules/posts.js';
import commentRoutes from './modules/comments.js';
import materialRoutes from './modules/materials.js';
import classRoutes from './modules/classes.js';
import messageRoutes from './modules/messages.js';
import notificationRoutes from './modules/notifications.js';
import announcementRoutes from './modules/announcements.js';
import statsRoutes from './modules/stats.js';
import aiRoutes from './modules/ai.js';
import uploadRoutes from './modules/upload.js';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  fs.mkdirSync(config.uploadDir, { recursive: true });
  app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d' }));

  app.get('/api/health', (req, res) => res.json({ code: 0, message: 'ok', data: { time: new Date().toISOString() } }));

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/roles', roleRoutes);
  app.use('/api/tags', tagRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/materials', materialRoutes);
  app.use('/api/classes', classRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/announcements', announcementRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/upload', uploadRoutes);

  // 生产环境：托管前端构建产物
  const distDir = path.resolve(ROOT_DIR, '..', 'web', 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api|\/uploads).*/, (req, res) => res.sendFile(path.join(distDir, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
