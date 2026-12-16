<template>
  <div class="page">
    <div class="editor-layout">
      <div class="card card-pad">
        <div class="head">
          <h2>{{ isEdit ? '编辑帖子' : '发布学习交流帖' }}</h2>
          <span class="muted small">支持富文本、图片上传与标签分类，发布后会出现在论坛列表</span>
        </div>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
          <el-form-item label="标题" prop="title">
            <el-input v-model="form.title" maxlength="80" show-word-limit placeholder="一句话概括你的内容，例如「分享一个坚持 90 天的精听方法」" size="large" />
          </el-form-item>

          <div class="row">
            <el-form-item label="分类" prop="category">
              <el-select v-model="form.category" style="width: 100%">
                <el-option v-for="c in CATEGORIES" :key="c.value" :label="c.label" :value="c.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="语种" prop="language">
              <el-select v-model="form.language" style="width: 100%">
                <el-option v-for="l in LANGUAGES" :key="l" :label="l" :value="l" />
              </el-select>
            </el-form-item>
            <el-form-item label="话题标签（可多选）">
              <el-select v-model="form.tagIds" multiple filterable collapse-tags style="width: 100%" placeholder="选择相关标签">
                <el-option v-for="t in tags" :key="t.id" :label="t.name" :value="t.id" />
              </el-select>
            </el-form-item>
          </div>

          <el-form-item label="正文" prop="content">
            <div class="editor-wrap">
              <Toolbar :editor="editorRef" :default-config="toolbarConfig" mode="default" class="toolbar" />
              <Editor
                v-model="form.content"
                :default-config="editorConfig"
                mode="default"
                class="editor"
                @on-created="handleCreated"
              />
            </div>
          </el-form-item>

          <div class="submit-row">
            <el-button @click="$router.back()">取消</el-button>
            <el-button type="primary" :loading="saving" @click="submit">{{ isEdit ? '保存修改' : '立即发布' }}</el-button>
          </div>
        </el-form>
      </div>

      <aside class="tips card card-pad">
        <h4>发帖提示</h4>
        <ul>
          <li>标题尽量具体，方便同学检索与回答；</li>
          <li>提问请写清已尝试的方法与具体卡点；</li>
          <li>分享经验建议附上可复用的步骤或清单；</li>
          <li>图片支持 jpg/png/webp，单张不超过 5MB；</li>
          <li>含广告、代写等内容的评论会被人工审核。</li>
        </ul>
        <div class="tip-box">
          <strong>示例结构</strong>
          <p>背景 → 我的做法 → 效果数据 → 建议</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Editor, Toolbar } from '@wangeditor/editor-for-vue';
import '@wangeditor/editor/dist/css/style.css';
import { postApi, tagApi, uploadApi } from '@/api';
import { CATEGORIES, LANGUAGES } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const formRef = ref();
const tags = ref([]);
const saving = ref(false);
const editorRef = shallowRef();

const isEdit = computed(() => !!route.params.id);

const form = reactive({
  title: '',
  category: 'discussion',
  language: '英语',
  tagIds: [],
  content: '',
});

const rules = {
  title: [
    { required: true, message: '请输入标题', trigger: 'blur' },
    { min: 4, max: 80, message: '标题长度 4-80 字', trigger: 'blur' },
  ],
  content: [
    {
      validator: (rule, value, cb) => {
        const text = String(value || '').replace(/<[^>]+>/g, '').trim();
        cb(text.length >= 5 ? undefined : new Error('正文内容太短'));
      },
      trigger: 'change',
    },
  ],
};

const toolbarConfig = {
  excludeKeys: ['group-video', 'fullScreen', 'insertVideo', 'uploadVideo'],
};

const editorConfig = {
  placeholder: '开始写作吧：你在学什么语种？遇到什么问题？有哪些经验可以分享？',
  MENU_CONF: {
    uploadImage: {
      async customUpload(file, insertFn) {
        try {
          const res = await uploadApi.image(file);
          insertFn(res.url, file.name, res.url);
          ElMessage.success('图片已插入');
        } catch {
          ElMessage.error('图片上传失败');
        }
      },
    },
  },
};

function handleCreated(editor) {
  editorRef.value = editor;
}

// 以编辑器实例为准同步正文，避免仅依赖 v-model 时出现内容未回写
function syncEditorContent() {
  if (editorRef.value) form.content = editorRef.value.getHtml();
}

async function submit() {
  syncEditorContent();
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  saving.value = true;
  try {
    if (isEdit.value) {
      await postApi.update(route.params.id, { ...form });
      ElMessage.success('修改已保存');
      router.push(`/post/${route.params.id}`);
    } else {
      const res = await postApi.create({ ...form });
      ElMessage.success('发布成功');
      router.push(`/post/${res.id}`);
    }
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  tags.value = await tagApi.list();
  if (isEdit.value) {
    const post = await postApi.detail(route.params.id);
    form.title = post.title;
    form.category = post.category;
    form.language = post.language;
    form.tagIds = (post.tags || []).map((t) => t.id);
    form.content = post.content;
  }
});

onBeforeUnmount(() => {
  const editor = editorRef.value;
  if (editor) editor.destroy();
});
</script>

<style scoped>
.editor-layout { display: grid; grid-template-columns: 1fr 270px; gap: 18px; align-items: start; }
.head { margin-bottom: 18px; }
.head h2 { font-size: 19px; }
.head span { display: block; margin-top: 6px; }
.row { display: grid; grid-template-columns: 1fr 1fr 1.4fr; gap: 14px; }
.editor-wrap { width: 100%; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: #fff; }
.toolbar { border-bottom: 1px solid var(--line); }
.editor { height: 460px; overflow-y: auto; }
.submit-row { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }

.tips { position: sticky; top: 0; }
.tips h4 { font-size: 14px; margin-bottom: 10px; }
.tips ul { padding-left: 16px; margin: 0; color: var(--ink-2); font-size: 12.5px; line-height: 1.9; }
.tip-box { margin-top: 16px; padding: 12px; border-radius: 10px; background: var(--brand-soft); font-size: 12px; }
.tip-box p { margin: 6px 0 0; color: var(--brand); }

@media (max-width: 1080px) {
  .editor-layout { grid-template-columns: 1fr; }
  .row { grid-template-columns: 1fr; }
}
</style>
