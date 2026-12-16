<template>
  <div class="auth-page">
    <div class="auth-left">
      <div class="brandline">
        <div class="logo">语</div>
        <div>
          <h1>语汇 LangHub</h1>
          <p>基于 Web 的外语学习交流平台</p>
        </div>
      </div>
      <div class="slogan">
        <h2>让每一次练习<br />都被看见</h2>
        <p>多语种学习社区 · 教师答疑 · 班级管理 · 学习资料 · AI 学习助手</p>
      </div>
      <ul class="feature-list">
        <li v-for="f in features" :key="f.title">
          <div class="dot"></div>
          <div>
            <strong>{{ f.title }}</strong>
            <span>{{ f.desc }}</span>
          </div>
        </li>
      </ul>
      <div class="lang-chips">
        <span v-for="l in ['English', '日本語', '한국어', 'Français', 'Español']" :key="l">{{ l }}</span>
      </div>
    </div>

    <div class="auth-right">
      <div class="panel card">
        <el-tabs v-model="tab" class="tabs">
          <el-tab-pane label="账号登录" name="login">
            <el-form ref="loginRef" :model="loginForm" :rules="loginRules" label-position="top" @submit.prevent>
              <el-form-item label="用户名" prop="username">
                <el-input v-model="loginForm.username" size="large" placeholder="请输入用户名" :prefix-icon="User" />
              </el-form-item>
              <el-form-item label="密码" prop="password">
                <el-input
                  v-model="loginForm.password"
                  size="large"
                  type="password"
                  show-password
                  placeholder="请输入密码"
                  :prefix-icon="Lock"
                  @keyup.enter="doLogin"
                />
              </el-form-item>
              <el-button type="primary" size="large" class="submit" :loading="loading" @click="doLogin">登 录</el-button>
            </el-form>

            <div class="demo">
              <div class="demo-title">演示账号（点击直接填入）</div>
              <div class="demo-list">
                <div v-for="acc in demoAccounts" :key="acc.username" class="demo-item" @click="fill(acc)">
                  <el-tag size="small" :type="acc.type" effect="plain">{{ acc.role }}</el-tag>
                  <span>{{ acc.username }} / {{ acc.password }}</span>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane label="注册账号" name="register">
            <el-form ref="registerRef" :model="registerForm" :rules="registerRules" label-position="top" @submit.prevent>
              <el-form-item label="用户名" prop="username">
                <el-input v-model="registerForm.username" placeholder="4-20 位字母、数字或下划线" />
              </el-form-item>
              <el-form-item label="昵称" prop="nickname">
                <el-input v-model="registerForm.nickname" placeholder="在社区中展示的名字" />
              </el-form-item>
              <div class="row">
                <el-form-item label="密码" prop="password">
                  <el-input v-model="registerForm.password" type="password" show-password placeholder="至少 6 位" />
                </el-form-item>
                <el-form-item label="确认密码" prop="confirm">
                  <el-input v-model="registerForm.confirm" type="password" show-password placeholder="再次输入密码" />
                </el-form-item>
              </div>
              <div class="row">
                <el-form-item label="邮箱" prop="email">
                  <el-input v-model="registerForm.email" placeholder="选填" />
                </el-form-item>
                <el-form-item label="目标语种" prop="language">
                  <el-select v-model="registerForm.language" style="width: 100%">
                    <el-option v-for="l in LANGUAGES" :key="l" :label="l" :value="l" />
                  </el-select>
                </el-form-item>
              </div>
              <el-button type="primary" size="large" class="submit" :loading="loading" @click="doRegister">注册并登录</el-button>
              <p class="tip">注册账号默认为「学生」角色，教师账号由管理员在后台创建。</p>
            </el-form>
          </el-tab-pane>
        </el-tabs>
      </div>
      <p class="copyright">© 2026 语汇 LangHub · 毕业设计作品</p>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { User, Lock } from '@element-plus/icons-vue';
import { useAuthStore } from '@/stores/auth';
import { LANGUAGES } from '@/utils/format';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const tab = ref('login');
const loading = ref(false);
const loginRef = ref();
const registerRef = ref();

const features = [
  { title: '学习交流社区', desc: '富文本发帖、话题标签、评论点赞收藏' },
  { title: '教师在线答疑', desc: '班级资料、私信咨询、问题专区' },
  { title: 'AI 学习助手', desc: '语法辨析、词汇用法、学习计划生成' },
  { title: '可视化数据统计', desc: '浏览量、互动量、发帖热词一目了然' },
];

const demoAccounts = [
  { role: '管理员', username: 'admin', password: 'admin123', type: 'danger' },
  { role: '教师', username: 'teacher1', password: '123456', type: 'warning' },
  { role: '学生', username: 'student1', password: '123456', type: 'primary' },
];

const loginForm = reactive({ username: '', password: '' });
const loginRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

const registerForm = reactive({
  username: '',
  nickname: '',
  password: '',
  confirm: '',
  email: '',
  language: '英语',
});

const registerRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_]{4,20}$/, message: '4-20 位字母、数字或下划线', trigger: 'blur' },
  ],
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
  confirm: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    {
      validator: (rule, value, cb) => (value === registerForm.password ? cb() : cb(new Error('两次输入的密码不一致'))),
      trigger: 'blur',
    },
  ],
};

function fill(acc) {
  tab.value = 'login';
  loginForm.username = acc.username;
  loginForm.password = acc.password;
}

async function doLogin() {
  await loginRef.value.validate().catch(() => false);
  loading.value = true;
  try {
    const user = await auth.login({ ...loginForm });
    ElMessage.success(`欢迎回来，${user.nickname}`);
    const redirect = route.query.redirect;
    router.push(redirect || (auth.hasPerm(['dashboard:view']) ? '/dashboard' : '/forum'));
  } finally {
    loading.value = false;
  }
}

async function doRegister() {
  const valid = await registerRef.value.validate().catch(() => false);
  if (!valid) return;
  loading.value = true;
  try {
    const user = await auth.register({
      username: registerForm.username,
      nickname: registerForm.nickname,
      password: registerForm.password,
      email: registerForm.email,
      language: registerForm.language,
    });
    ElMessage.success(`注册成功，欢迎加入语汇，${user.nickname}`);
    router.push('/dashboard');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.auth-page { display: flex; min-height: 100vh; background: #fff; }

.auth-left {
  flex: 1.1; padding: 48px 56px; color: #fff; display: flex; flex-direction: column;
  background: radial-gradient(circle at 18% 20%, #6d63ff 0%, transparent 45%),
    radial-gradient(circle at 82% 78%, #0d9488 0%, transparent 42%),
    linear-gradient(140deg, #312e81, #4f46e5 55%, #4338ca);
  position: relative; overflow: hidden;
}
.auth-left::after {
  content: ''; position: absolute; inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.16) 1px, transparent 1px);
  background-size: 22px 22px; opacity: 0.5;
}
.brandline { display: flex; align-items: center; gap: 14px; z-index: 1; }
.logo { width: 46px; height: 46px; border-radius: 14px; background: rgba(255, 255, 255, 0.16); display: grid; place-items: center; font-size: 24px; font-weight: 700; backdrop-filter: blur(4px); }
.brandline h1 { font-size: 20px; }
.brandline p { margin: 4px 0 0; font-size: 12px; opacity: 0.75; }

.slogan { margin-top: 64px; z-index: 1; }
.slogan h2 { font-size: 38px; line-height: 1.35; font-weight: 700; letter-spacing: 1px; }
.slogan p { margin-top: 16px; opacity: 0.82; font-size: 14px; }

.feature-list { list-style: none; padding: 0; margin: 44px 0 0; display: grid; gap: 18px; z-index: 1; }
.feature-list li { display: flex; gap: 12px; align-items: flex-start; }
.feature-list .dot { width: 8px; height: 8px; border-radius: 50%; background: #7dd3c0; margin-top: 7px; flex-shrink: 0; box-shadow: 0 0 0 4px rgba(125, 211, 192, 0.18); }
.feature-list strong { display: block; font-size: 14px; }
.feature-list span { font-size: 12px; opacity: 0.72; }

.lang-chips { margin-top: auto; display: flex; gap: 8px; flex-wrap: wrap; z-index: 1; }
.lang-chips span { padding: 5px 12px; border-radius: 999px; background: rgba(255, 255, 255, 0.14); font-size: 12px; }

.auth-right { flex: 0.9; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px; background: #fafbff; }
.panel { width: 100%; max-width: 430px; padding: 28px 32px 24px; box-shadow: var(--shadow-md); }
.tabs :deep(.el-tabs__header) { margin-bottom: 22px; }
.submit { width: 100%; margin-top: 6px; letter-spacing: 4px; font-weight: 600; }
.demo { margin-top: 22px; padding-top: 16px; border-top: 1px dashed var(--line); }
.demo-title { font-size: 12px; color: var(--ink-3); margin-bottom: 10px; }
.demo-list { display: grid; gap: 8px; }
.demo-item { display: flex; align-items: center; gap: 10px; font-size: 12px; color: var(--ink-2); cursor: pointer; padding: 6px 8px; border-radius: 8px; }
.demo-item:hover { background: var(--brand-soft); color: var(--brand); }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.tip { font-size: 12px; color: var(--ink-3); margin: 12px 0 0; }
.copyright { margin-top: 22px; font-size: 12px; color: var(--ink-3); }

@media (max-width: 980px) {
  .auth-left { display: none; }
  .auth-right { flex: 1; }
}
</style>
