import http from './http';

export const authApi = {
  login: (data) => http.post('/auth/login', data),
  register: (data) => http.post('/auth/register', data),
  profile: () => http.get('/auth/profile'),
  updateProfile: (data) => http.put('/auth/profile', data),
  changePassword: (data) => http.put('/auth/password', data),
  teachers: (keyword = '') => http.get('/auth/teachers', { params: { keyword } }),
};

export const userApi = {
  list: (params) => http.get('/users', { params }),
  detail: (id) => http.get(`/users/${id}`),
  create: (data) => http.post('/users', data),
  update: (id, data) => http.put(`/users/${id}`, data),
  remove: (id) => http.delete(`/users/${id}`),
  setStatus: (id, status) => http.put(`/users/${id}/status`, { status }),
  resetPassword: (id, password) => http.put(`/users/${id}/reset-password`, { password }),
  setRoles: (id, roleCodes) => http.put(`/users/${id}/roles`, { roleCodes }),
};

export const roleApi = {
  list: () => http.get('/roles'),
  permissions: () => http.get('/roles/permissions'),
  create: (data) => http.post('/roles', data),
  update: (id, data) => http.put(`/roles/${id}`, data),
  remove: (id) => http.delete(`/roles/${id}`),
  assign: (id, permissionCodes) => http.put(`/roles/${id}/permissions`, { permissionCodes }),
};

export const tagApi = {
  list: () => http.get('/tags'),
  create: (data) => http.post('/tags', data),
  update: (id, data) => http.put(`/tags/${id}`, data),
  remove: (id) => http.delete(`/tags/${id}`),
};

export const postApi = {
  list: (params) => http.get('/posts', { params }),
  detail: (id) => http.get(`/posts/${id}`),
  create: (data) => http.post('/posts', data),
  update: (id, data) => http.put(`/posts/${id}`, data),
  remove: (id) => http.delete(`/posts/${id}`),
  mine: (params) => http.get('/posts/mine', { params }),
  favorites: () => http.get('/posts/favorites'),
  like: (id) => http.post(`/posts/${id}/like`),
  favorite: (id) => http.post(`/posts/${id}/favorite`),
  setStatus: (id, status, remark) => http.put(`/posts/${id}/status`, { status, remark }),
  setTop: (id, data) => http.put(`/posts/${id}/top`, data),
};

export const commentApi = {
  list: (postId) => http.get('/comments', { params: { postId } }),
  manage: (params) => http.get('/comments/manage', { params }),
  create: (data) => http.post('/comments', data),
  remove: (id) => http.delete(`/comments/${id}`),
  like: (id) => http.post(`/comments/${id}/like`),
  audit: (id, status, remark) => http.put(`/comments/${id}/audit`, { status, remark }),
};

export const materialApi = {
  list: (params) => http.get('/materials', { params }),
  create: (data) => http.post('/materials', data),
  update: (id, data) => http.put(`/materials/${id}`, data),
  remove: (id) => http.delete(`/materials/${id}`),
  download: (id) => http.post(`/materials/${id}/download`),
};

export const classApi = {
  list: (params) => http.get('/classes', { params }),
  detail: (id) => http.get(`/classes/${id}`),
  create: (data) => http.post('/classes', data),
  update: (id, data) => http.put(`/classes/${id}`, data),
  remove: (id) => http.delete(`/classes/${id}`),
  join: (code) => http.post('/classes/join', { code }),
  removeMember: (id, userId) => http.delete(`/classes/${id}/members/${userId}`),
};

export const messageApi = {
  consultants: () => http.get('/messages/consultants'),
  conversations: () => http.get('/messages/conversations'),
  chat: (userId) => http.get(`/messages/chat/${userId}`),
  send: (data) => http.post('/messages', data),
  read: (userId) => http.put(`/messages/read/${userId}`),
  unreadCount: () => http.get('/messages/unread-count'),
  setConsult: (data) => http.put('/messages/consult-setting', data),
};

export const noticeApi = {
  list: (params) => http.get('/notifications', { params }),
  read: (id) => http.put(`/notifications/${id}/read`),
  readAll: () => http.put('/notifications/read-all'),
};

export const announcementApi = {
  list: (params) => http.get('/announcements', { params }),
  manage: (params) => http.get('/announcements/manage', { params }),
  detail: (id) => http.get(`/announcements/${id}`),
  create: (data) => http.post('/announcements', data),
  update: (id, data) => http.put(`/announcements/${id}`, data),
  publish: (id, publish) => http.put(`/announcements/${id}/publish`, { publish }),
  remove: (id) => http.delete(`/announcements/${id}`),
};

export const statsApi = {
  overview: (days) => http.get('/stats/overview', { params: { days } }),
  dashboard: () => http.get('/stats/dashboard'),
};

export const aiApi = {
  suggestions: () => http.get('/ai/suggestions'),
  conversations: () => http.get('/ai/conversations'),
  createConversation: (title) => http.post('/ai/conversations', { title }),
  messages: (id) => http.get(`/ai/conversations/${id}`),
  remove: (id) => http.delete(`/ai/conversations/${id}`),
  chat: (data) => http.post('/ai/chat', data),
};

export const uploadApi = {
  image: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return http.post('/upload/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  file: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return http.post('/upload/file', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};
