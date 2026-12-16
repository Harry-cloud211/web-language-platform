import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { ElMessage } from 'element-plus';

export const MENUS = [
  {
    group: '学习空间',
    items: [
      { path: '/dashboard', title: '数据概览', icon: 'Odometer', perm: ['dashboard:view'] },
      { path: '/forum', title: '学习论坛', icon: 'ChatDotRound' },
      { path: '/post/create', title: '发布帖子', icon: 'EditPen', perm: ['post:create'] },
      { path: '/my', title: '我的空间', icon: 'Collection' },
    ],
  },
  {
    group: '教学互动',
    items: [
      { path: '/materials', title: '学习资料', icon: 'Notebook', perm: ['material:view'] },
      { path: '/classes', title: '我的班级', icon: 'School', perm: ['class:view'] },
      { path: '/messages', title: '私信咨询', icon: 'ChatLineSquare', perm: ['message:send', 'message:consult'] },
    ],
  },
  {
    group: '服务',
    items: [
      { path: '/ai', title: 'AI 学习助手', icon: 'MagicStick', perm: ['ai:use'] },
      { path: '/announcements', title: '平台公告', icon: 'Bell', perm: ['announcement:view'] },
    ],
  },
  {
    group: '管理后台',
    items: [
      { path: '/admin/users', title: '用户管理', icon: 'User', perm: ['user:list'] },
      { path: '/admin/roles', title: '角色权限', icon: 'Key', perm: ['role:list'] },
      { path: '/admin/posts', title: '帖子管理', icon: 'Files', perm: ['post:manage'] },
      { path: '/admin/comments', title: '评论审核', icon: 'ChatDotSquare', perm: ['comment:audit'] },
      { path: '/admin/tags', title: '标签管理', icon: 'PriceTag', perm: ['tag:manage'] },
      { path: '/admin/announcements', title: '公告管理', icon: 'Notification', perm: ['announcement:manage'] },
      { path: '/admin/stats', title: '统计图表', icon: 'TrendCharts', perm: ['stats:view'] },
    ],
  },
];

const routes = [
  { path: '/login', name: 'login', component: () => import('@/views/Login.vue'), meta: { public: true, title: '登录' } },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'dashboard', component: () => import('@/views/Dashboard.vue'), meta: { title: '数据概览', perm: ['dashboard:view'] } },
      { path: 'forum', name: 'forum', component: () => import('@/views/forum/PostList.vue'), meta: { title: '学习论坛' } },
      { path: 'post/create', name: 'post-create', component: () => import('@/views/forum/PostEditor.vue'), meta: { title: '发布帖子', perm: ['post:create'] } },
      { path: 'post/:id', name: 'post-detail', component: () => import('@/views/forum/PostDetail.vue'), meta: { title: '帖子详情' } },
      { path: 'post/:id/edit', name: 'post-edit', component: () => import('@/views/forum/PostEditor.vue'), meta: { title: '编辑帖子' } },
      { path: 'my', name: 'my', component: () => import('@/views/MySpace.vue'), meta: { title: '我的空间' } },
      { path: 'materials', name: 'materials', component: () => import('@/views/Materials.vue'), meta: { title: '学习资料', perm: ['material:view'] } },
      { path: 'classes', name: 'classes', component: () => import('@/views/Classes.vue'), meta: { title: '我的班级', perm: ['class:view'] } },
      { path: 'classes/:id', name: 'class-detail', component: () => import('@/views/ClassDetail.vue'), meta: { title: '班级详情', perm: ['class:view'] } },
      { path: 'messages', name: 'messages', component: () => import('@/views/Messages.vue'), meta: { title: '私信咨询', perm: ['message:send', 'message:consult'] } },
      { path: 'ai', name: 'ai', component: () => import('@/views/AiAssistant.vue'), meta: { title: 'AI 学习助手', perm: ['ai:use'] } },
      { path: 'announcements', name: 'announcements', component: () => import('@/views/Announcements.vue'), meta: { title: '平台公告', perm: ['announcement:view'] } },
      { path: 'announcements/:id', name: 'announcement-detail', component: () => import('@/views/AnnouncementDetail.vue'), meta: { title: '公告详情', perm: ['announcement:view'] } },
      { path: 'profile', name: 'profile', component: () => import('@/views/Profile.vue'), meta: { title: '个人资料' } },
      { path: 'admin/users', name: 'admin-users', component: () => import('@/views/admin/Users.vue'), meta: { title: '用户管理', perm: ['user:list'] } },
      { path: 'admin/roles', name: 'admin-roles', component: () => import('@/views/admin/Roles.vue'), meta: { title: '角色权限', perm: ['role:list'] } },
      { path: 'admin/posts', name: 'admin-posts', component: () => import('@/views/admin/Posts.vue'), meta: { title: '帖子管理', perm: ['post:manage'] } },
      { path: 'admin/comments', name: 'admin-comments', component: () => import('@/views/admin/Comments.vue'), meta: { title: '评论审核', perm: ['comment:audit'] } },
      { path: 'admin/tags', name: 'admin-tags', component: () => import('@/views/admin/Tags.vue'), meta: { title: '标签管理', perm: ['tag:manage'] } },
      { path: 'admin/announcements', name: 'admin-announcements', component: () => import('@/views/admin/Announcements.vue'), meta: { title: '公告管理', perm: ['announcement:manage'] } },
      { path: 'admin/stats', name: 'admin-stats', component: () => import('@/views/admin/Stats.vue'), meta: { title: '统计图表', perm: ['stats:view'] } },
    ],
  },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFound.vue'), meta: { public: true, title: '页面不存在' } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach(async (to) => {
  document.title = to.meta.title ? `${to.meta.title} · 语汇 LangHub` : '语汇 LangHub';
  if (to.meta.public) return true;
  const auth = useAuthStore();
  if (!auth.token) return { path: '/login', query: { redirect: to.fullPath } };
  if (!auth.user) {
    try {
      await auth.fetchProfile();
    } catch {
      auth.logout();
      return { path: '/login' };
    }
  }
  if (to.meta.perm && !auth.hasPerm(to.meta.perm)) {
    ElMessage.warning('你没有访问该页面的权限');
    return { path: auth.hasPerm(['dashboard:view']) ? '/dashboard' : '/forum' };
  }
  return true;
});

export default router;
