<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">公告管理</h2>
        <p class="page-sub">发布平台通知、活动与规则说明，草稿不会对学生展示</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreate">新建公告</el-button>
    </div>

    <div class="card card-pad filters">
      <el-radio-group v-model="query.status" @change="reload">
        <el-radio-button value="all">全部</el-radio-button>
        <el-radio-button value="published">已发布</el-radio-button>
        <el-radio-button value="draft">草稿</el-radio-button>
      </el-radio-group>
      <div class="grow"></div>
      <el-button @click="reload">刷新</el-button>
    </div>

    <div class="card mt-16">
      <el-table :data="list" v-loading="loading" style="width: 100%">
        <el-table-column label="标题" min-width="280">
          <template #default="{ row }">
            <div class="title-cell">
              <el-tag v-if="row.is_top" size="small" type="danger" effect="plain">置顶</el-tag>
              <span>{{ row.title }}</span>
            </div>
            <div class="muted small">{{ row.summary }}</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag size="small" :type="row.status === 'published' ? 'success' : 'info'" effect="light">
              {{ row.status === 'published' ? '已发布' : '草稿' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="view_count" label="浏览" width="80" align="center" />
        <el-table-column label="发布时间" width="170">
          <template #default="{ row }">
            <span class="muted small">{{ row.published_at || '未发布' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" align="right">
          <template #default="{ row }">
            <el-button v-if="row.status !== 'published'" link type="success" size="small" @click="publish(row, true)">发布</el-button>
            <el-button v-else link type="warning" size="small" @click="publish(row, false)">下线</el-button>
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pager">
        <el-pagination v-model:current-page="query.page" :page-size="query.pageSize" :total="total" layout="total, prev, pager, next" background @current-change="load" />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑公告' : '新建公告'" width="720px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="公告标题" prop="title">
          <el-input v-model="form.title" maxlength="60" show-word-limit />
        </el-form-item>
        <el-form-item label="公告正文" prop="content">
          <div class="editor-wrap">
            <Toolbar :editor="editorRef" :default-config="toolbarConfig" mode="default" class="toolbar" />
            <Editor v-model="form.content" :default-config="editorConfig" mode="default" class="editor" @on-created="onCreated" />
          </div>
        </el-form-item>
        <div class="row">
          <el-form-item label="状态">
            <el-radio-group v-model="form.status">
              <el-radio value="draft">保存草稿</el-radio>
              <el-radio value="published">立即发布</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="是否置顶">
            <el-switch v-model="form.isTop" />
          </el-form-item>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, reactive, ref, shallowRef } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { Editor, Toolbar } from '@wangeditor/editor-for-vue';
import '@wangeditor/editor/dist/css/style.css';
import { announcementApi } from '@/api';

const loading = ref(true);
const list = ref([]);
const total = ref(0);
const dialogVisible = ref(false);
const saving = ref(false);
const editing = ref(null);
const formRef = ref();
const editorRef = shallowRef();

const query = reactive({ status: 'all', page: 1, pageSize: 10 });
const form = reactive({ title: '', content: '', status: 'draft', isTop: false });
const rules = {
  title: [{ required: true, message: '请输入公告标题', trigger: 'blur' }],
  content: [
    {
      validator: (rule, value, cb) => {
        const text = String(value || '').replace(/<[^>]+>/g, '').trim();
        cb(text.length >= 5 ? undefined : new Error('公告内容太短'));
      },
      trigger: 'change',
    },
  ],
};

const toolbarConfig = { excludeKeys: ['group-video', 'fullScreen'] };
const editorConfig = { placeholder: '填写公告内容…' };

function onCreated(editor) {
  editorRef.value = editor;
}

async function load() {
  loading.value = true;
  try {
    const data = await announcementApi.manage({ ...query });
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
  Object.assign(form, { title: '', content: '', status: 'draft', isTop: false });
  dialogVisible.value = true;
}

function openEdit(row) {
  editing.value = row;
  Object.assign(form, { title: row.title, content: row.content, status: row.status, isTop: !!row.is_top });
  dialogVisible.value = true;
}

async function save() {
  if (editorRef.value) form.content = editorRef.value.getHtml();
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  saving.value = true;
  try {
    const payload = { title: form.title, content: form.content, status: form.status, isTop: form.isTop ? 1 : 0 };
    if (editing.value) await announcementApi.update(editing.value.id, payload);
    else await announcementApi.create(payload);
    ElMessage.success('保存成功');
    dialogVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function publish(row, value) {
  await announcementApi.publish(row.id, value);
  ElMessage.success(value ? '公告已发布' : '公告已下线');
  load();
}

async function remove(row) {
  await ElMessageBox.confirm(`确定删除公告《${row.title}》吗？`, '删除公告', { type: 'warning' });
  await announcementApi.remove(row.id);
  ElMessage.success('已删除');
  load();
}

onMounted(load);
onBeforeUnmount(() => editorRef.value && editorRef.value.destroy());
</script>

<style scoped>
.filters { display: flex; align-items: center; gap: 12px; }
.title-cell { display: flex; align-items: center; gap: 6px; font-size: 13.5px; font-weight: 600; margin-bottom: 4px; }
.pager { display: flex; justify-content: flex-end; padding: 14px 16px; }
.editor-wrap { width: 100%; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.toolbar { border-bottom: 1px solid var(--line); }
.editor { height: 320px; overflow-y: auto; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
</style>
