import axios from 'axios';
import { ElMessage } from 'element-plus';

const http = axios.create({ baseURL: '/api', timeout: 30000 });

function toLogin() {
  localStorage.removeItem('langhub_token');
  if (!location.pathname.startsWith('/login')) location.href = '/login';
}

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('langhub_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && typeof body.code !== 'undefined' && body.code !== 0) {
      ElMessage.error(body.message || '请求失败');
      if (body.code === 401) toLogin();
      return Promise.reject(new Error(body.message));
    }
    return body?.data;
  },
  (error) => {
    const status = error?.response?.status;
    const msg = error?.response?.data?.message || (status === 401 ? '登录状态已失效，请重新登录' : '网络异常，请稍后重试');
    if (status === 401) toLogin();
    else ElMessage.error(msg);
    return Promise.reject(error);
  },
);

export default http;
