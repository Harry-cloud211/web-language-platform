<template>
  <div class="page">
    <div class="profile-layout">
      <aside class="card side">
        <div class="avatar-wrap">
          <el-upload :show-file-list="false" :http-request="uploadAvatar" accept="image/*" :disabled="!canEdit">
            <el-avatar :size="86" :style="{ background: avatarColor(auth.user?.nickname) }">
              <img v-if="auth.user?.avatar" :src="auth.user.avatar" alt="" />
              <span v-else class="initial">{{ initials(auth.user?.nickname) }}</span>
            </el-avatar>
            <div v-if="canEdit" class="avatar-mask">更换头像</div>
          </el-upload>
        </div>
        <h3>{{ auth.user?.nickname }}</h3>
        <div class="role-row">
          <el-tag size="small" :type="auth.primaryRole === 'admin' ? 'danger' : auth.primaryRole === 'teacher' ? 'warning' : 'primary'" effect="light">
            {{ auth.roleName }}
          </el-tag>
          <el-tag size="small" effect="plain">{{ auth.user?.language }}</el-tag>
          <el-tag size="small" effect="plain" type="info">{{ auth.user?.level }}</el-tag>
        </div>
        <p class="bio muted">{{ auth.user?.bio || '还没有填写个人简介' }}</p>
        <div class="info-list">
          <div><span>用户名</span><strong>{{ auth.user?.username }}</strong></div>
          <div><span>邮箱</span><strong>{{ auth.user?.email || '未填写' }}</strong></div>
          <div><span>注册时间</span><strong>{{ formatDateTime(auth.user?.created_at) }}</strong></div>
          <div><span>最近登录</span><strong>{{ formatDateTime(auth.user?.last_login_at) || '—' }}</strong></div>
        </div>
      </aside>

      <section class="card main">
        <el-tabs v-model="tab">
          <el-tab-pane label="基本资料" name="basic">
            <el-form :model="form" label-width="90px" class="form">
              <el-form-item label="昵称">
                <el-input v-model="form.nickname" maxlength="20" />
              </el-form-item>
              <el-form-item label="邮箱">
                <el-input v-model="form.email" placeholder="用于接收通知" />
              </el-form-item>
              <el-form-item label="手机号">
                <el-input v-model="form.phone" placeholder="选填" />
              </el-form-item>
              <el-form-item label="性别">
                <el-radio-group v-model="form.gender">
                  <el-radio value="male">男</el-radio>
                  <el-radio value="female">女</el-radio>
                  <el-radio value="unknown">不公开</el-radio>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="目标语种">
                <el-select v-model="form.language" style="width: 200px">
                  <el-option v-for="l in LANGUAGES" :key="l" :label="l" :value="l" />
                </el-select>
              </el-form-item>
              <el-form-item label="当前水平">
                <el-select v-model="form.level" style="width: 200px">
                  <el-option v-for="l in LEVELS" :key="l" :label="l" :value="l" />
                </el-select>
              </el-form-item>
              <el-form-item label="个人简介">
                <el-input v-model="form.bio" type="textarea" :rows="3" maxlength="120" show-word-limit placeholder="介绍一下你的学习目标或教学方向" />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" :loading="saving" @click="saveProfile">保存资料</el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <el-tab-pane v-if="auth.hasPerm(['message:consult'])" label="咨询设置" name="consult">
            <div class="consult-card">
              <div class="flex between center">
                <div>
                  <strong>接收学生私信咨询</strong>
                  <p class="muted small">开启后学生可在「私信咨询」中主动联系你，关闭后将无法发起新咨询。</p>
                </div>
                <el-switch v-model="consultForm.acceptConsult" @change="saveConsult" />
              </div>
              <el-form-item label="咨询说明" label-width="90px" class="mt-16">
                <el-input v-model="consultForm.consultIntro" type="textarea" :rows="3" maxlength="100" show-word-limit placeholder="例如：工作日 19:00-21:00 在线，可咨询四六级备考与口语训练" />
              </el-form-item>
              <el-button type="primary" :loading="saving" @click="saveConsult(false)">保存设置</el-button>
            </div>
          </el-tab-pane>

          <el-tab-pane label="安全设置" name="security">
            <el-form :model="pwdForm" label-width="90px" class="form">
              <el-form-item label="原密码">
                <el-input v-model="pwdForm.oldPassword" type="password" show-password />
              </el-form-item>
              <el-form-item label="新密码">
                <el-input v-model="pwdForm.newPassword" type="password" show-password placeholder="至少 6 位" />
              </el-form-item>
              <el-form-item label="确认新密码">
                <el-input v-model="pwdForm.confirm" type="password" show-password />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" :loading="saving" @click="savePassword">修改密码</el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>
        </el-tabs>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { authApi, uploadApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { LANGUAGES, LEVELS, avatarColor, formatDateTime, initials } from '@/utils/format';

const auth = useAuthStore();
const tab = ref('basic');
const saving = ref(false);
const canEdit = ref(true);

const form = reactive({ nickname: '', email: '', phone: '', gender: 'unknown', language: '英语', level: '初级', bio: '' });
const pwdForm = reactive({ oldPassword: '', newPassword: '', confirm: '' });
const consultForm = reactive({ acceptConsult: false, consultIntro: '' });

const roleName = computed(() => auth.roleName);

async function uploadAvatar({ file }) {
  const res = await uploadApi.image(file);
  const user = await authApi.updateProfile({ avatar: res.url });
  auth.user = { ...auth.user, ...user };
  ElMessage.success('头像已更新');
}

async function saveProfile() {
  if (!form.nickname.trim()) return ElMessage.warning('昵称不能为空');
  saving.value = true;
  try {
    const user = await authApi.updateProfile({ ...form });
    auth.user = { ...auth.user, ...user };
    ElMessage.success('资料已保存');
  } finally {
    saving.value = false;
  }
}

async function saveConsult(showMessage = true) {
  saving.value = true;
  try {
    const res = await authApi.updateProfile({
      accept_consult: consultForm.acceptConsult ? 1 : 0,
      consult_intro: consultForm.consultIntro,
    });
    auth.user = { ...auth.user, ...res };
    if (showMessage !== false) ElMessage.success('咨询设置已更新');
  } finally {
    saving.value = false;
  }
}

async function savePassword() {
  if (pwdForm.newPassword !== pwdForm.confirm) return ElMessage.warning('两次输入的新密码不一致');
  if (pwdForm.newPassword.length < 6) return ElMessage.warning('新密码至少 6 位');
  saving.value = true;
  try {
    await authApi.changePassword({ oldPassword: pwdForm.oldPassword, newPassword: pwdForm.newPassword });
    ElMessage.success('密码修改成功，请重新登录');
    setTimeout(() => {
      auth.logout();
      location.href = '/login';
    }, 800);
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  const u = auth.user || {};
  Object.assign(form, {
    nickname: u.nickname || '',
    email: u.email || '',
    phone: u.phone || '',
    gender: u.gender || 'unknown',
    language: u.language || '英语',
    level: u.level || '初级',
    bio: u.bio || '',
  });
  consultForm.acceptConsult = !!u.accept_consult;
  consultForm.consultIntro = u.consult_intro || '';
});
</script>

<style scoped>
.profile-layout { display: grid; grid-template-columns: 320px 1fr; gap: 18px; align-items: start; }
.side { padding: 26px 24px; text-align: center; }
.avatar-wrap { position: relative; display: inline-block; }
.initial { font-size: 30px; }
.avatar-mask {
  position: absolute; inset: 0; border-radius: 50%; background: rgba(17, 20, 32, 0.55); color: #fff;
  display: grid; place-items: center; font-size: 12px; opacity: 0; transition: opacity 0.2s;
}
.avatar-wrap:hover .avatar-mask { opacity: 1; }
.side h3 { margin-top: 12px; font-size: 17px; }
.role-row { display: flex; gap: 6px; justify-content: center; margin-top: 8px; flex-wrap: wrap; }
.bio { font-size: 12.5px; line-height: 1.7; margin: 12px 0 18px; }
.info-list { border-top: 1px dashed var(--line); padding-top: 14px; display: grid; gap: 10px; text-align: left; font-size: 13px; }
.info-list div { display: flex; justify-content: space-between; gap: 10px; }
.info-list span { color: var(--ink-3); }
.info-list strong { font-weight: 500; color: var(--ink-2); max-width: 170px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.main { padding: 20px 26px 26px; }
.form { max-width: 560px; margin-top: 8px; }
.consult-card { max-width: 640px; padding: 18px; border-radius: 12px; background: #fafbff; }
.consult-card p { margin: 6px 0 0; }
@media (max-width: 980px) { .profile-layout { grid-template-columns: 1fr; } }
</style>
