<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">标签管理</h2>
        <p class="page-sub">内容标签用于帖子归类与热词统计，删除标签会同步解除帖子关联</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增标签</el-button>
    </div>

    <div class="card card-pad">
      <div class="tag-grid" v-loading="loading">
        <div v-for="t in list" :key="t.id" class="tag-card" :style="{ borderColor: t.color + '55', background: t.color + '0d' }">
          <div class="tag-head">
            <span class="dot" :style="{ background: t.color }"></span>
            <strong :style="{ color: t.color }">{{ t.name }}</strong>
            <span class="count">{{ t.post_count }} 篇</span>
          </div>
          <p class="muted small">{{ t.description || '暂无说明' }}</p>
          <div class="tag-actions">
            <el-button link type="primary" size="small" @click="openEdit(t)">编辑</el-button>
            <el-button link type="danger" size="small" @click="remove(t)">删除</el-button>
          </div>
        </div>
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑标签' : '新增标签'" width="440px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="标签名称" prop="name">
          <el-input v-model="form.name" maxlength="12" show-word-limit placeholder="如 英语口语" />
        </el-form-item>
        <el-form-item label="标签颜色">
          <el-color-picker v-model="form.color" :predefine="predefine" />
          <span class="preview" :style="{ background: form.color + '1a', color: form.color, borderColor: form.color + '55' }"># {{ form.name || '标签' }}</span>
        </el-form-item>
        <el-form-item label="标签说明">
          <el-input v-model="form.description" type="textarea" :rows="3" maxlength="60" show-word-limit />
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
import { Plus } from '@element-plus/icons-vue';
import { tagApi } from '@/api';

const loading = ref(true);
const list = ref([]);
const dialogVisible = ref(false);
const saving = ref(false);
const editing = ref(null);
const formRef = ref();
const form = reactive({ name: '', color: '#409eff', description: '' });
const rules = { name: [{ required: true, message: '请输入标签名称', trigger: 'blur' }] };
const predefine = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#8b5cf6', '#0d9488', '#db2777', '#2c3e50'];

async function load() {
  loading.value = true;
  try {
    list.value = await tagApi.list();
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  Object.assign(form, { name: '', color: '#409eff', description: '' });
  dialogVisible.value = true;
}

function openEdit(t) {
  editing.value = t;
  Object.assign(form, { name: t.name, color: t.color, description: t.description });
  dialogVisible.value = true;
}

async function save() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  saving.value = true;
  try {
    if (editing.value) await tagApi.update(editing.value.id, { ...form });
    else await tagApi.create({ ...form });
    ElMessage.success('保存成功');
    dialogVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function remove(t) {
  await ElMessageBox.confirm(`删除标签「${t.name}」后，相关帖子将失去该标签，确定继续吗？`, '删除标签', { type: 'warning' });
  await tagApi.remove(t.id);
  ElMessage.success('已删除');
  load();
}

onMounted(load);
</script>

<style scoped>
.tag-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; min-height: 80px; }
.tag-card { border: 1px solid; border-radius: 12px; padding: 14px 16px; display: flex; flex-direction: column; gap: 8px; }
.tag-head { display: flex; align-items: center; gap: 8px; }
.dot { width: 8px; height: 8px; border-radius: 50%; }
.count { margin-left: auto; font-size: 12px; color: var(--ink-3); }
.tag-card p { margin: 0; line-height: 1.6; min-height: 32px; }
.tag-actions { display: flex; justify-content: flex-end; gap: 6px; }
.preview { margin-left: 14px; font-size: 12px; padding: 2px 10px; border-radius: 999px; border: 1px solid; }
@media (max-width: 1100px) { .tag-grid { grid-template-columns: repeat(2, 1fr); } }
</style>
