<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">学习资料</h2>
        <p class="page-sub">教师上传的讲义、课程与练习，可按语种和类型筛选</p>
      </div>
      <el-button v-if="auth.hasPerm(['material:create'])" type="primary" :icon="Upload" @click="openCreate">上传资料</el-button>
    </div>

    <div class="card card-pad filters">
      <el-input v-model="query.keyword" placeholder="搜索资料标题或描述" clearable :prefix-icon="Search" style="width: 260px" @keyup.enter="load" @clear="load" />
      <el-select v-model="query.language" placeholder="全部语种" clearable style="width: 130px" @change="load">
        <el-option v-for="l in LANGUAGES" :key="l" :label="l" :value="l" />
      </el-select>
      <el-select v-model="query.type" placeholder="全部类型" clearable style="width: 140px" @change="load">
        <el-option v-for="t in MATERIAL_TYPES" :key="t.value" :label="t.label" :value="t.value" />
      </el-select>
      <el-checkbox v-if="auth.hasPerm(['material:create'])" v-model="query.mine" label="只看我上传的" @change="load" />
      <div class="grow"></div>
      <el-button @click="load">查询</el-button>
    </div>

    <div v-loading="loading" class="grid mt-16">
      <div v-for="m in list" :key="m.id" class="material card">
        <div class="material-top">
          <div class="type-icon" :class="m.type">
            <el-icon><component :is="materialTypeOf(m.type).icon" /></el-icon>
          </div>
          <div class="grow">
            <div class="material-title">{{ m.title }}</div>
            <div class="muted small">
              {{ materialTypeOf(m.type).label }} · {{ m.language }}
              <template v-if="m.class_name"> · {{ m.class_name }}</template>
            </div>
          </div>
          <el-dropdown v-if="canManage(m)" trigger="click" @command="(cmd) => onCommand(cmd, m)">
            <el-icon class="more"><MoreFilled /></el-icon>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="edit">编辑资料</el-dropdown-item>
                <el-dropdown-item command="delete" divided>删除资料</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>

        <p class="material-desc">{{ m.description || '暂无描述' }}</p>

        <div class="material-foot">
          <div class="teacher">
            <el-avatar :size="22" :style="{ background: avatarColor(m.teacher_name) }">{{ initials(m.teacher_name) }}</el-avatar>
            <span class="small">{{ m.teacher_name }}</span>
          </div>
          <div class="foot-right">
            <span class="muted small">{{ m.download_count }} 次访问</span>
            <el-button size="small" type="primary" plain @click="open(m)">
              {{ m.type === 'link' ? '访问链接' : '下载资料' }}
            </el-button>
          </div>
        </div>
      </div>
      <el-empty v-if="!loading && !list.length" description="暂无符合条件的资料" style="grid-column: 1 / -1" />
    </div>

    <div v-if="total > pageSize" class="pager">
      <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next" background @current-change="load" />
    </div>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑学习资料' : '上传学习资料'" width="560px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="资料标题" prop="title">
          <el-input v-model="form.title" maxlength="60" show-word-limit placeholder="例如：四级听力高频场景词（PDF讲义）" />
        </el-form-item>
        <div class="row">
          <el-form-item label="类型">
            <el-select v-model="form.type" style="width: 100%">
              <el-option v-for="t in MATERIAL_TYPES" :key="t.value" :label="t.label" :value="t.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="语种">
            <el-select v-model="form.language" style="width: 100%">
              <el-option v-for="l in LANGUAGES" :key="l" :label="l" :value="l" />
            </el-select>
          </el-form-item>
          <el-form-item label="所属班级">
            <el-select v-model="form.classId" clearable placeholder="不限定班级" style="width: 100%">
              <el-option v-for="c in myClasses" :key="c.id" :label="c.name" :value="c.id" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="资料描述">
          <el-input v-model="form.description" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="简单说明资料内容与适用对象" />
        </el-form-item>

        <el-form-item label="资料文件">
          <el-upload :show-file-list="false" :http-request="doUpload" :disabled="form.type === 'link'">
            <el-button :icon="Upload" :disabled="form.type === 'link'">选择文件</el-button>
            <span v-if="form.fileName" class="file-name">{{ form.fileName }}</span>
            <span v-else class="muted small" style="margin-left: 10px">支持 pdf/doc/ppt/zip 等，≤30MB</span>
          </el-upload>
        </el-form-item>

        <el-form-item v-if="form.type === 'link' || form.linkUrl" label="外部链接">
          <el-input v-model="form.linkUrl" placeholder="https://…" />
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
import { MoreFilled, Search, Upload } from '@element-plus/icons-vue';
import { classApi, materialApi, uploadApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { LANGUAGES, MATERIAL_TYPES, avatarColor, initials, materialTypeOf } from '@/utils/format';

const auth = useAuthStore();
const loading = ref(true);
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 9;
const myClasses = ref([]);

const query = reactive({ keyword: '', language: '', type: '', mine: false });

const dialogVisible = ref(false);
const saving = ref(false);
const editing = ref(null);
const formRef = ref();
const form = reactive({ title: '', description: '', type: 'document', language: '英语', classId: null, fileUrl: '', fileName: '', linkUrl: '' });
const rules = { title: [{ required: true, message: '请输入资料标题', trigger: 'blur' }] };

const canManage = (m) => m.is_owner || auth.roleCodes.includes('admin');

async function load() {
  loading.value = true;
  try {
    const data = await materialApi.list({
      page: page.value,
      pageSize,
      keyword: query.keyword || undefined,
      language: query.language || undefined,
      type: query.type || undefined,
      mine: query.mine ? 1 : undefined,
    });
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  Object.assign(form, { title: '', description: '', type: 'document', language: '英语', classId: null, fileUrl: '', fileName: '', linkUrl: '' });
  dialogVisible.value = true;
}

function openEdit(m) {
  editing.value = m;
  Object.assign(form, {
    title: m.title,
    description: m.description,
    type: m.type,
    language: m.language,
    classId: m.class_id,
    fileUrl: m.file_url,
    fileName: m.file_name,
    linkUrl: m.link_url,
  });
  dialogVisible.value = true;
}

async function doUpload({ file }) {
  const res = await uploadApi.file(file);
  form.fileUrl = res.url;
  form.fileName = res.name;
  ElMessage.success('文件上传成功');
}

async function save() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  if (!form.fileUrl && !form.linkUrl) return ElMessage.warning('请上传文件或填写外部链接');
  saving.value = true;
  try {
    if (editing.value) await materialApi.update(editing.value.id, { ...form });
    else await materialApi.create({ ...form });
    ElMessage.success('已保存');
    dialogVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function open(m) {
  const res = await materialApi.download(m.id);
  m.download_count = res.downloadCount;
  if (!res.url) return ElMessage.warning('该资料暂无文件');
  window.open(res.url, '_blank');
}

async function onCommand(cmd, m) {
  if (cmd === 'edit') return openEdit(m);
  await ElMessageBox.confirm(`确定删除《${m.title}》吗？`, '删除资料', { type: 'warning' });
  await materialApi.remove(m.id);
  ElMessage.success('已删除');
  load();
}

onMounted(async () => {
  await load();
  if (auth.hasPerm(['class:manage'])) {
    classApi.list({ mine: 'teaching' }).then((data) => (myClasses.value = data));
  }
});
</script>

<style scoped>
.filters { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; min-height: 100px; }
.material { padding: 16px 18px; display: flex; flex-direction: column; gap: 10px; transition: transform 0.15s, box-shadow 0.15s; }
.material:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.material-top { display: flex; gap: 12px; align-items: flex-start; }
.type-icon { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; font-size: 20px; color: #fff; flex-shrink: 0; }
.type-icon.document { background: linear-gradient(135deg, #60a5fa, #2563eb); }
.type-icon.video { background: linear-gradient(135deg, #f472b6, #db2777); }
.type-icon.link { background: linear-gradient(135deg, #a78bfa, #7c3aed); }
.type-icon.exercise { background: linear-gradient(135deg, #34d399, #0d9488); }
.material-title { font-size: 14.5px; font-weight: 600; line-height: 1.5; }
.material-desc { font-size: 13px; color: var(--ink-2); line-height: 1.7; margin: 0; min-height: 42px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.material-foot { display: flex; align-items: center; justify-content: space-between; border-top: 1px dashed var(--line); padding-top: 10px; }
.teacher { display: flex; align-items: center; gap: 6px; }
.foot-right { display: flex; align-items: center; gap: 10px; }
.more { cursor: pointer; color: var(--ink-3); }
.row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
.file-name { margin-left: 10px; font-size: 12px; color: var(--brand); }
.pager { display: flex; justify-content: center; margin-top: 20px; }
@media (max-width: 1100px) { .grid { grid-template-columns: 1fr 1fr; } }
@media (max-width: 700px) { .grid { grid-template-columns: 1fr; } }
</style>
