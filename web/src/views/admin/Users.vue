<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">用户管理</h2>
        <p class="page-sub">管理平台账号、角色与状态（管理员、教师、学生）</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增用户</el-button>
    </div>

    <div class="card card-pad filters">
      <el-input v-model="query.keyword" placeholder="搜索用户名 / 昵称 / 邮箱" clearable :prefix-icon="Search" style="width: 260px" @keyup.enter="reload" @clear="reload" />
      <el-select v-model="query.role" placeholder="全部角色" clearable style="width: 140px" @change="reload">
        <el-option v-for="r in ROLES" :key="r.value" :label="r.label" :value="r.value" />
      </el-select>
      <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 140px" @change="reload">
        <el-option label="正常" :value="1" />
        <el-option label="已禁用" :value="0" />
      </el-select>
      <div class="grow"></div>
      <span class="muted small">共 {{ total }} 个账号</span>
      <el-button @click="reload">查询</el-button>
    </div>

    <div class="card mt-16">
      <el-table :data="list" v-loading="loading" style="width: 100%">
        <el-table-column label="用户" min-width="190">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :size="34" :style="{ background: avatarColor(row.nickname) }">
                <img v-if="row.avatar" :src="row.avatar" alt="" />
                <span v-else>{{ initials(row.nickname) }}</span>
              </el-avatar>
              <div>
                <div class="cell-name">{{ row.nickname }}</div>
                <div class="muted small">@{{ row.username }}</div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="角色" width="110">
          <template #default="{ row }">
            <el-tag v-for="code in (row.role_codes || '').split(',')" :key="code" size="small" :type="roleOf(code)?.color || 'info'" effect="plain">
              {{ roleOf(code)?.label || code }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="学习方向" width="150">
          <template #default="{ row }">
            <span class="small">{{ row.language }} · {{ row.level }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="post_count" label="帖子" width="80" align="center" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-switch :model-value="row.status === 1" :disabled="row.id === auth.user?.id" @change="(v) => toggleStatus(row, v)" />
          </template>
        </el-table-column>
        <el-table-column label="最近登录" width="160">
          <template #default="{ row }">
            <span class="small muted">{{ row.last_login_at || '从未登录' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="190" align="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button link type="warning" size="small" @click="resetPwd(row)">重置密码</el-button>
            <el-button link type="danger" size="small" :disabled="row.id === auth.user?.id" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pager">
        <el-pagination v-model:current-page="query.page" :page-size="query.pageSize" :total="total" layout="total, prev, pager, next" background @current-change="load" />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑用户' : '新增用户'" width="520px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="86px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" :disabled="!!editing" placeholder="4-20 位字母、数字或下划线" />
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="form.nickname" />
        </el-form-item>
        <el-form-item v-if="!editing" label="初始密码" prop="password">
          <el-input v-model="form.password" placeholder="默认 123456" />
        </el-form-item>
        <el-form-item label="角色" prop="roleCode">
          <el-select v-model="form.roleCode" style="width: 100%" :disabled="editing?.id === auth.user?.id">
            <el-option v-for="r in ROLES" :key="r.value" :label="r.label" :value="r.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" />
        </el-form-item>
        <div class="row">
          <el-form-item label="语种">
            <el-select v-model="form.language" style="width: 100%">
              <el-option v-for="l in LANGUAGES" :key="l" :label="l" :value="l" />
            </el-select>
          </el-form-item>
          <el-form-item label="水平">
            <el-select v-model="form.level" style="width: 100%">
              <el-option v-for="l in LEVELS" :key="l" :label="l" :value="l" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item v-if="form.roleCode === 'teacher'" label="接受咨询">
          <el-switch v-model="form.acceptConsult" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search } from '@element-plus/icons-vue';
import { userApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { LANGUAGES, LEVELS, ROLES, avatarColor, initials, roleOf } from '@/utils/format';

const auth = useAuthStore();
const loading = ref(true);
const list = ref([]);
const total = ref(0);
const dialogVisible = ref(false);
const saving = ref(false);
const editing = ref(null);
const formRef = ref();

const query = reactive({ keyword: '', role: '', status: '', page: 1, pageSize: 10 });
const form = reactive({ username: '', nickname: '', password: '123456', roleCode: 'student', email: '', language: '英语', level: '初级', acceptConsult: false });
const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_]{4,20}$/, message: '4-20 位字母、数字或下划线', trigger: 'blur' },
  ],
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
  roleCode: [{ required: true, message: '请选择角色', trigger: 'change' }],
};

async function load() {
  loading.value = true;
  try {
    const data = await userApi.list({ ...query, keyword: query.keyword || undefined, role: query.role || undefined, status: query.status });
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

function reload() {
  query.page = 1;
  load();
}

function openCreate() {
  editing.value = null;
  Object.assign(form, { username: '', nickname: '', password: '123456', roleCode: 'student', email: '', language: '英语', level: '初级', acceptConsult: false });
  dialogVisible.value = true;
}

function openEdit(row) {
  editing.value = row;
  Object.assign(form, {
    username: row.username,
    nickname: row.nickname,
    password: '',
    roleCode: (row.role_codes || 'student').split(',')[0],
    email: row.email,
    language: row.language,
    level: row.level,
    acceptConsult: !!row.accept_consult,
  });
  dialogVisible.value = true;
}

async function save() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  saving.value = true;
  try {
    if (editing.value) {
      await userApi.update(editing.value.id, {
        nickname: form.nickname,
        email: form.email,
        language: form.language,
        level: form.level,
        roleCode: form.roleCode,
        accept_consult: form.acceptConsult ? 1 : 0,
      });
    } else {
      await userApi.create({ ...form });
    }
    ElMessage.success('保存成功');
    dialogVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(row, value) {
  await userApi.setStatus(row.id, value ? 1 : 0);
  row.status = value ? 1 : 0;
  ElMessage.success(value ? '已启用该账号' : '已禁用该账号');
}

async function resetPwd(row) {
  const { value } = await ElMessageBox.prompt(`为 ${row.nickname} 设置新密码`, '重置密码', {
    inputValue: '123456',
    inputPattern: /^.{6,}$/,
    inputErrorMessage: '密码至少 6 位',
  });
  await userApi.resetPassword(row.id, value);
  ElMessage.success('密码已重置');
}

async function remove(row) {
  await ElMessageBox.confirm(`确定删除用户 ${row.nickname} 吗？该操作不可恢复。`, '删除用户', { type: 'warning' });
  await userApi.remove(row.id);
  ElMessage.success('已删除');
  load();
}

onMounted(load);
</script>

<style scoped>
.filters { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.user-cell { display: flex; align-items: center; gap: 10px; }
.cell-name { font-size: 13.5px; font-weight: 600; }
.pager { display: flex; justify-content: flex-end; padding: 14px 16px; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
</style>
