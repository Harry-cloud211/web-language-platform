<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">我的班级</h2>
        <p class="page-sub">教师可创建班级并分享邀请码，学生凭邀请码加入</p>
      </div>
      <div class="flex gap-8">
        <el-button v-if="auth.hasPerm(['class:manage'])" type="primary" :icon="Plus" @click="openCreate">创建班级</el-button>
        <el-button v-else @click="joinVisible = true">加入班级</el-button>
      </div>
    </div>

    <el-radio-group v-model="filter" class="mb" @change="load">
      <el-radio-button value="all">全部班级</el-radio-button>
      <el-radio-button value="mine">{{ auth.primaryRole === 'teacher' ? '我创建的' : '我加入的' }}</el-radio-button>
    </el-radio-group>

    <div v-loading="loading" class="grid">
      <div v-for="c in list" :key="c.id" class="class-card card" @click="$router.push(`/classes/${c.id}`)">
        <div class="class-head">
          <div class="class-avatar" :style="{ background: avatarColor(c.name) }">{{ c.name.slice(0, 1) }}</div>
          <div class="grow">
            <div class="class-name">{{ c.name }}</div>
            <div class="muted small">{{ c.language }} · {{ c.teacher_name }}</div>
          </div>
          <el-tag v-if="c.joined" size="small" type="success" effect="plain">已加入</el-tag>
        </div>
        <p class="class-desc">{{ c.description || '暂无班级介绍' }}</p>
        <div class="class-foot">
          <span class="meta"><el-icon><User /></el-icon>{{ c.member_count }} 人</span>
          <span class="meta"><el-icon><Document /></el-icon>{{ c.material_count }} 份资料</span>
          <span class="code">邀请码 {{ c.code }}</span>
        </div>
      </div>
      <el-empty v-if="!loading && !list.length" description="暂无班级" style="grid-column: 1 / -1" />
    </div>

    <el-dialog v-model="createVisible" title="创建班级" width="480px">
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="班级名称" prop="name">
          <el-input v-model="form.name" placeholder="例如：英语口语实训班" />
        </el-form-item>
        <el-form-item label="语种">
          <el-select v-model="form.language" style="width: 100%">
            <el-option v-for="l in LANGUAGES" :key="l" :label="l" :value="l" />
          </el-select>
        </el-form-item>
        <el-form-item label="班级介绍">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="教学重点、上课安排等" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="create">创建</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="joinVisible" title="加入班级" width="420px">
      <p class="muted small">输入教师提供的邀请码（6-10 位字母数字，不区分大小写）即可加入班级。</p>
      <el-input v-model="joinCode" maxlength="10" placeholder="例如 ENG2026" style="margin-top: 12px; text-transform: uppercase" />
      <template #footer>
        <el-button @click="joinVisible = false">取消</el-button>
        <el-button type="primary" :loading="joining" @click="join">加入</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Document, Plus, User } from '@element-plus/icons-vue';
import { classApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { LANGUAGES, avatarColor } from '@/utils/format';

const router = useRouter();
const auth = useAuthStore();
const loading = ref(true);
const list = ref([]);
const filter = ref('all');
const createVisible = ref(false);
const joinVisible = ref(false);
const joinCode = ref('');
const joining = ref(false);
const saving = ref(false);
const formRef = ref();

const form = reactive({ name: '', language: '英语', description: '' });
const rules = { name: [{ required: true, message: '请输入班级名称', trigger: 'blur' }] };

async function load() {
  loading.value = true;
  try {
    list.value = await classApi.list({
      mine: filter.value === 'all' ? undefined : auth.primaryRole === 'teacher' ? 'teaching' : 'joined',
    });
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  Object.assign(form, { name: '', language: '英语', description: '' });
  createVisible.value = true;
}

async function create() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  saving.value = true;
  try {
    const res = await classApi.create({ ...form });
    ElMessage.success(`创建成功，邀请码：${res.code}`);
    createVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function join() {
  if (!joinCode.value.trim()) return ElMessage.warning('请输入邀请码');
  joining.value = true;
  try {
    const res = await classApi.join(joinCode.value.trim().toUpperCase());
    ElMessage.success('加入成功');
    joinVisible.value = false;
    router.push(`/classes/${res.classId}`);
  } finally {
    joining.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.mb { margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; min-height: 100px; }
.class-card { padding: 18px; cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; display: flex; flex-direction: column; gap: 10px; }
.class-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }
.class-head { display: flex; align-items: center; gap: 12px; }
.class-avatar { width: 44px; height: 44px; border-radius: 14px; color: #fff; display: grid; place-items: center; font-size: 18px; font-weight: 600; }
.class-name { font-size: 15px; font-weight: 600; }
.class-desc { font-size: 13px; color: var(--ink-2); line-height: 1.7; margin: 0; min-height: 44px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.class-foot { display: flex; align-items: center; gap: 14px; border-top: 1px dashed var(--line); padding-top: 10px; font-size: 12px; color: var(--ink-3); flex-wrap: wrap; }
.meta { display: inline-flex; align-items: center; gap: 4px; }
.code { margin-left: auto; background: var(--brand-soft); color: var(--brand); padding: 2px 8px; border-radius: 999px; font-size: 11px; }
@media (max-width: 1100px) { .grid { grid-template-columns: 1fr 1fr; } }
@media (max-width: 700px) { .grid { grid-template-columns: 1fr; } }
</style>
