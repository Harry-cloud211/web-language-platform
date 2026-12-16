<template>
  <div class="layout">
    <aside class="sidebar" :class="{ collapsed }">
      <div class="brand" @click="router.push('/')">
        <div class="logo">语</div>
        <div v-show="!collapsed" class="brand-text">
          <strong>语汇 LangHub</strong>
          <span>外语学习交流平台</span>
        </div>
      </div>

      <el-scrollbar class="menu-scroll">
        <el-menu :default-active="activeMenu" :collapse="collapsed" router :collapse-transition="false">
          <template v-for="group in visibleMenus" :key="group.group">
            <div v-show="!collapsed" class="menu-group">{{ group.group }}</div>
            <el-menu-item v-for="item in group.items" :key="item.path" :index="item.path">
              <el-icon><component :is="item.icon" /></el-icon>
              <template #title>{{ item.title }}</template>
            </el-menu-item>
          </template>
        </el-menu>
      </el-scrollbar>

      <div class="sidebar-foot" @click="collapsed = !collapsed">
        <el-icon><component :is="collapsed ? 'DArrowRight' : 'DArrowLeft'" /></el-icon>
        <span v-show="!collapsed">收起菜单</span>
      </div>
    </aside>

    <section class="main">
      <header class="topbar">
        <div class="left">
          <h2 class="topbar-title">{{ route.meta.title || '学习空间' }}</h2>
          <el-tag v-if="auth.user" size="small" :type="roleTagType" effect="light" round>{{ auth.roleName }}</el-tag>
        </div>

        <div class="right">
          <el-input
            v-model="keyword"
            class="search"
            placeholder="搜索帖子、话题…"
            :prefix-icon="Search"
            clearable
            @keyup.enter="doSearch"
          />
          <el-tooltip content="私信" placement="bottom">
            <el-badge :value="auth.unread.messages" :hidden="!auth.unread.messages" class="icon-btn">
              <el-icon @click="router.push('/messages')"><ChatDotRound /></el-icon>
            </el-badge>
          </el-tooltip>

          <el-popover placement="bottom-end" :width="360" trigger="click" @show="loadNotifications">
            <template #reference>
              <el-badge :value="auth.unread.notifications" :hidden="!auth.unread.notifications" class="icon-btn">
                <el-icon><Bell /></el-icon>
              </el-badge>
            </template>
            <div class="notice-head">
              <strong>消息通知</strong>
              <el-button link type="primary" size="small" @click="readAll">全部已读</el-button>
            </div>
            <el-scrollbar max-height="320px">
              <div v-if="!notifications.length" class="notice-empty">暂无新消息</div>
              <div v-for="n in notifications" :key="n.id" class="notice-item" :class="{ unread: !n.is_read }" @click="openNotice(n)">
                <div class="notice-title">{{ n.title }}</div>
                <div class="notice-content">{{ n.content }}</div>
                <div class="notice-time">{{ timeAgo(n.created_at) }}</div>
              </div>
            </el-scrollbar>
          </el-popover>

          <el-dropdown trigger="click" @command="onCommand">
            <div class="user-chip">
              <el-avatar :size="32" :style="{ background: avatarColor(auth.user?.nickname) }">
                <img v-if="auth.user?.avatar" :src="auth.user.avatar" alt="" />
                <span v-else>{{ initials(auth.user?.nickname) }}</span>
              </el-avatar>
              <span class="nickname">{{ auth.user?.nickname }}</span>
              <el-icon><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile" :icon="User">个人资料</el-dropdown-item>
                <el-dropdown-item command="my" :icon="Collection">我的空间</el-dropdown-item>
                <el-dropdown-item command="logout" :icon="SwitchButton" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, User, Collection, SwitchButton } from '@element-plus/icons-vue';
import { MENUS } from '@/router';
import { useAuthStore } from '@/stores/auth';
import { noticeApi } from '@/api';
import { avatarColor, initials, timeAgo } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const collapsed = ref(false);
const keyword = ref('');
const notifications = ref([]);

const visibleMenus = computed(() =>
  MENUS.map((group) => ({ ...group, items: group.items.filter((item) => auth.hasPerm(item.perm)) })).filter(
    (group) => group.items.length,
  ),
);

const activeMenu = computed(() => `/${route.path.split('/')[1] || 'dashboard'}`);

const roleTagType = computed(() => ({ admin: 'danger', teacher: 'warning', student: 'primary' }[auth.primaryRole] || 'primary'));

function doSearch() {
  router.push({ path: '/forum', query: { keyword: keyword.value || undefined } });
}

async function loadNotifications() {
  const data = await noticeApi.list({ pageSize: 8 });
  notifications.value = data.list;
}

async function openNotice(n) {
  if (!n.is_read) {
    await noticeApi.read(n.id);
    n.is_read = 1;
    auth.refreshUnread();
  }
  if (n.link) router.push(n.link);
}

async function readAll() {
  await noticeApi.readAll();
  notifications.value = notifications.value.map((n) => ({ ...n, is_read: 1 }));
  auth.refreshUnread();
}

function onCommand(command) {
  if (command === 'logout') {
    ElMessageBox.confirm('确定要退出当前账号吗？', '退出登录', { type: 'warning', confirmButtonText: '退出' })
      .then(() => {
        auth.logout();
        ElMessage.success('已退出登录');
        router.push('/login');
      })
      .catch(() => {});
    return;
  }
  if (command === 'profile') router.push('/profile');
  if (command === 'my') router.push('/my');
}

let timer = null;
onMounted(() => {
  timer = setInterval(() => auth.refreshUnread(), 60000);
});
onBeforeUnmount(() => timer && clearInterval(timer));
</script>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; background: var(--bg); }

.sidebar {
  width: 232px; flex-shrink: 0; background: #fff; border-right: 1px solid var(--line);
  display: flex; flex-direction: column; transition: width 0.2s ease;
}
.sidebar.collapsed { width: 68px; }

.brand { display: flex; align-items: center; gap: 10px; padding: 18px 16px 14px; cursor: pointer; }
.logo {
  width: 38px; height: 38px; border-radius: 12px; flex-shrink: 0;
  background: linear-gradient(135deg, #6366f1, #4f46e5 60%, #0d9488);
  color: #fff; font-size: 20px; font-weight: 700; display: grid; place-items: center;
}
.brand-text { display: flex; flex-direction: column; line-height: 1.3; overflow: hidden; }
.brand-text strong { font-size: 15px; white-space: nowrap; }
.brand-text span { font-size: 11px; color: var(--ink-3); white-space: nowrap; }

.menu-scroll { flex: 1; overflow: hidden; }
.menu-group { padding: 14px 20px 6px; font-size: 11px; color: #aab0bd; letter-spacing: 1px; }

.sidebar-foot {
  display: flex; align-items: center; gap: 8px; justify-content: center;
  padding: 12px; border-top: 1px solid var(--line); color: var(--ink-3);
  font-size: 12px; cursor: pointer;
}
.sidebar-foot:hover { color: var(--brand); background: #fafaff; }

.main { flex: 1; display: flex; flex-direction: column; min-width: 0; }

.topbar {
  height: 64px; flex-shrink: 0; background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px); border-bottom: 1px solid var(--line);
  display: flex; align-items: center; justify-content: space-between; padding: 0 24px; gap: 16px;
}
.topbar .left { display: flex; align-items: center; gap: 10px; }
.topbar-title { font-size: 17px; font-weight: 600; }
.topbar .right { display: flex; align-items: center; gap: 18px; }
.search { width: 240px; }

.icon-btn { cursor: pointer; color: var(--ink-2); font-size: 19px; display: inline-flex; }
.icon-btn:hover { color: var(--brand); }

.user-chip {
  display: flex; align-items: center; gap: 8px; cursor: pointer; padding: 4px 8px 4px 4px;
  border-radius: 999px; transition: background 0.15s;
}
.user-chip:hover { background: #f4f5fb; }
.nickname { font-size: 13px; max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.content { flex: 1; overflow-y: auto; }

.notice-head { display: flex; align-items: center; justify-content: space-between; padding-bottom: 8px; border-bottom: 1px solid var(--line); }
.notice-empty { text-align: center; color: var(--ink-3); padding: 24px 0; font-size: 13px; }
.notice-item { padding: 10px 8px; border-radius: 8px; cursor: pointer; }
.notice-item:hover { background: #f7f8fc; }
.notice-item.unread .notice-title::before {
  content: ''; display: inline-block; width: 6px; height: 6px; border-radius: 50%;
  background: #f56c6c; margin-right: 6px; vertical-align: middle;
}
.notice-title { font-size: 13px; font-weight: 600; }
.notice-content { font-size: 12px; color: var(--ink-2); margin-top: 4px; line-height: 1.5; }
.notice-time { font-size: 11px; color: var(--ink-3); margin-top: 4px; }

@media (max-width: 900px) {
  .sidebar { display: none; }
  .search { display: none; }
}
</style>
