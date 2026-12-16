import { defineStore } from 'pinia';
import { authApi } from '@/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('langhub_token') || '',
    user: null,
    unread: { notifications: 0, messages: 0 },
    loading: false,
  }),
  getters: {
    isLogin: (state) => !!state.token && !!state.user,
    roleCodes: (state) => state.user?.roleCodes || [],
    permissions: (state) => state.user?.permissions || [],
    primaryRole: (state) => state.user?.primaryRole || 'student',
    roleName(state) {
      const map = { admin: '管理员', teacher: '教师', student: '学生' };
      return map[state.user?.primaryRole] || '学生';
    },
  },
  actions: {
    hasPerm(codes) {
      if (!codes || !codes.length) return true;
      if (this.roleCodes.includes('admin')) return true;
      return codes.some((c) => this.permissions.includes(c));
    },
    async login(payload) {
      const data = await authApi.login(payload);
      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('langhub_token', data.token);
      await this.fetchProfile();
      return data.user;
    },
    async register(payload) {
      const data = await authApi.register(payload);
      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('langhub_token', data.token);
      return data.user;
    },
    async fetchProfile() {
      if (!this.token) return null;
      this.loading = true;
      try {
        const data = await authApi.profile();
        this.user = data.user;
        this.unread = data.unread;
        return data.user;
      } finally {
        this.loading = false;
      }
    },
    async refreshUnread() {
      try {
        const data = await authApi.profile();
        this.unread = data.unread;
        this.user = { ...this.user, ...data.user };
      } catch {
        /* 忽略刷新失败 */
      }
    },
    logout() {
      this.token = '';
      this.user = null;
      this.unread = { notifications: 0, messages: 0 };
      localStorage.removeItem('langhub_token');
    },
  },
});
