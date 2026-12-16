# 语汇 LangHub · 基于 Web 的外语学习交流平台

毕业设计作品：前后端分离实现的外语学习社区，基于 **RBAC 权限模型**，提供管理员 / 教师 / 学生三种角色，覆盖内容发布、评论审核、班级教学、私信咨询、学习资料与 AI 学习助手。

## 技术栈

| 层次 | 选型 | 说明 |
| --- | --- | --- |
| 前端 | Vue 3 + Vite 5 + Element Plus 2.8 + Pinia + Vue Router 4 | SPA，history 路由，wangEditor 5 富文本，ECharts 5 图表 |
| 后端 | Node.js 22 + Express 4 | ESM 模块，分层结构（config / db / middleware / modules / utils） |
| 数据库 | SQLite（Node 内置 `node:sqlite`） | 零外部依赖，21 张表，WAL 模式，真实 SQL 与索引 |
| 鉴权 | JWT（7 天）+ 权限点校验中间件 | `Authorization: Bearer <token>` |
| 上传 | multer 2 | 图片 5MB / 文件 30MB，静态托管 `/uploads` |

> 之所以选 Node + SQLite：本机无 Java / Maven / MySQL，该方案 `npm install` 后即可运行，仍然保留完整的 SQL 表结构与索引，适合毕设答辩现场演示。

## 快速开始

```bash
# 1. 安装依赖（首次）
cd server && npm install
cd ../web && npm install

# 2. 初始化数据库 + 演示数据
cd ../server && node --disable-warning=ExperimentalWarning src/db/seed.js --force

# 3. 启动后端（端口 3001，会同时托管 web/dist）
npm start

# 4. 开发模式启动前端（端口 5173，/api 与 /uploads 已代理到 3001）
cd ../web && npm run dev
```

访问 `http://localhost:3001`（生产构建版）或 `http://localhost:5173`（开发热更新版）。

前端改动后需重新构建：`cd web && npm run build`。

> 随附的 `语汇LangHub-毕设源码.zip` 已排除 `node_modules` 与 `server/data/*.db`（数据库运行中被占用），解压后按上面第 1~4 步执行即可，第 2 步会重新生成数据库与演示数据。

## 演示账号

| 角色 | 账号 / 密码 | 说明 |
| --- | --- | --- |
| 管理员 | `admin` / `admin123` | 全部 28 个权限点 |
| 教师 | `teacher1` / `123456` | 王雅琳老师（英语），已开咨询 |
| 教师 | `teacher2` / `123456` | 佐藤健太老师（日语） |
| 教师 | `teacher3` / `123456` | 金志勋老师（韩语），未开咨询 |
| 学生 | `student1` / `123456` | 陈一诺（英语 · 中级） |
| 学生 | `student2`~`student6` / `123456` | 林小雨、赵子昂、周可欣、孙浩然、吴梦琪 |

班级邀请码：`ENG2026`（英语口语实训班）、`JPN2026`（日语 N3 冲刺班）。

## 功能一览

**管理员**：用户与权限管理（角色-权限点勾选矩阵）、评论审核（通过 / 驳回并填理由）、公告发布与上下线、帖子管理（置顶 / 精华 / 下架 / 删除）、内容标签管理、统计图表（浏览量、互动量、发帖热词、分类分布、角色分布、语种分布、热门帖子）。

**教师**：发布 / 编辑 / 删除学习资料（文件或外链，可下载）、解答学生提问（帖子评论）、接收学生私信咨询（可开关咨询状态）、创建与管理班级（邀请码加入、移出成员、班级资料）。

**学生**：发布富文本学习帖（图片上传 + 多标签 + 分类 + 语种）、评论 / 二级回复 / 点赞 / 收藏、加入班级、向教师发起私信咨询、外语学习 AI 助手（语法、词汇、句型、写作模板、学习计划、发音训练）。

## 目录结构

```
基于web的外语学习交流平台/
├─ README.md
├─ docs/                      # 设计文档与测试记录
├─ server/                    # 后端
│  ├─ src/config.js           # 环境配置（端口、JWT、上传、AI）
│  ├─ src/index.js            # 启动入口
│  ├─ src/app.js              # Express 装配 + 静态托管 web/dist
│  ├─ src/db/                 # schema / 连接 / RBAC 配置 / 种子数据
│  ├─ src/middleware/         # auth（JWT + 权限点）、error
│  ├─ src/modules/            # 15 个业务模块，各自导出 router
│  ├─ src/utils/              # 响应封装、helper、JWT、AI 知识引擎
│  ├─ data/langhub.db         # SQLite 数据库文件
│  └─ uploads/                # 上传文件（含 demo/ 演示讲义）
└─ web/                       # 前端
   ├─ src/api/                # axios 实例 + 接口封装
   ├─ src/stores/auth.js      # 登录态与权限判断
   ├─ src/router/index.js     # 路由 + 权限守卫
   ├─ src/layouts/            # 主布局（侧栏按权限过滤）
   └─ src/views/              # 页面（含 admin/ 与 forum/ 子目录）
```

## 关键设计

- **RBAC**：用户 → 角色（多对多）→ 权限点；管理员在「角色权限」页勾选即可实时改变教师 / 学生的能力，菜单与接口双向校验（前端 `v-if` 过滤菜单，后端 `requirePerm` 拦截请求）。
- **评论审核**：评论命中敏感词库（加微信 / 代写 / 刷单 / 赌博 / 博彩 / 色情 / 办证 / 广告推广 / 代考 / fuck / shit 等）时写入 `status='pending'`，进入管理员审核队列；其余直接 `approved`。
- **AI 助手**：默认使用内置「外语学习知识引擎」（词库 20 条、句型库 20 条含日韩法西、语法专题 8 个、写作模板、学习计划、发音训练、资源推荐、句子结构启发式分析），离线可用；若配置 `AI_BASE_URL / AI_API_KEY / AI_MODEL` 则自动改走 OpenAI 兼容接口。
- **统一响应**：`{ code, message, data }`，`code === 401` 时前端自动跳登录页。

## 常见问题

- **启动报 `node:sqlite` 实验特性警告**：启动命令已加 `--disable-warning=ExperimentalWarning`，属正常现象，不影响运行。
- **想重置演示数据**：`cd server && node --disable-warning=ExperimentalWarning src/db/seed.js --force`（会清空并重建全部表）。
- **端口被占用**：改 `server/.env` 中的 `PORT`，或在 PowerShell 里 `Get-NetTCPConnection -LocalPort 3001` 找到进程后结束。

更多细节见 `docs/`：需求对照、系统设计、接口文档、运行演示脚本、功能测试记录。
