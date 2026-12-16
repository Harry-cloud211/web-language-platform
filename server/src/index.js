import { createApp } from './app.js';
import { config } from './config.js';
import { one } from './db/index.js';
import { ensureSeed } from './db/seed.js';

ensureSeed();

const app = createApp();
const server = app.listen(config.port, () => {
  const users = one('SELECT COUNT(*) c FROM users');
  console.log(`\n  外语学习交流平台 服务已启动`);
  console.log(`  接口地址: http://localhost:${config.port}/api`);
  console.log(`  静态资源: http://localhost:${config.port}/uploads`);
  console.log(`  数据库中已有用户: ${users.c} 个`);
  console.log(`  默认账号: admin / admin123 、teacher1 / 123456 、student1 / 123456\n`);
});

process.on('SIGINT', () => {
  server.close(() => process.exit(0));
});
