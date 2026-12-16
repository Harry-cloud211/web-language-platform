<template>
  <div class="page" v-loading="loading">
    <template v-if="cls">
      <div class="card head-card">
        <div class="head-left">
          <div class="avatar" :style="{ background: avatarColor(cls.name) }">{{ cls.name.slice(0, 1) }}</div>
          <div>
            <div class="title-row">
              <h2>{{ cls.name }}</h2>
              <el-tag size="small" effect="plain">{{ cls.language }}</el-tag>
              <el-tag v-if="cls.joined" size="small" type="success" effect="plain">已加入</el-tag>
            </div>
            <p class="muted">{{ cls.description || '暂无班级介绍' }}</p>
            <div class="meta-row">
              <span>任课教师：{{ cls.teacher_name }}</span>
              <span>邀请码：<strong class="code">{{ cls.code }}</strong></span>
              <span>创建于 {{ formatDateTime(cls.created_at) }}</span>
            </div>
          </div>
        </div>
        <div class="head-right">
          <div class="big-stat"><strong>{{ cls.member_count }}</strong><span>成员</span></div>
          <div class="big-stat"><strong>{{ cls.material_count }}</strong><span>资料</span></div>
          <div v-if="isOwner" class="owner-actions">
            <el-button size="small" @click="editVisible = true">编辑班级</el-button>
            <el-button size="small" type="danger" plain @click="remove">解散班级</el-button>
          </div>
        </div>
      </div>

      <el-tabs v-model="tab" class="mt-16">
        <el-tab-pane :label="`成员（${cls.members.length}）`" name="members">
          <div class="card">
            <el-table :data="cls.members" style="width: 100%">
              <el-table-column label="成员" min-width="200">
                <template #default="{ row }">
                  <div class="member">
                    <el-avatar :size="30" :style="{ background: avatarColor(row.nickname) }">{{ initials(row.nickname) }}</el-avatar>
                    <div>
                      <div class="member-name">{{ row.nickname }}</div>
                      <div class="muted small">{{ row.username }} · {{ row.level }}</div>
                    </div>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="language" label="学习语种" width="120" />
              <el-table-column prop="joined_at" label="加入时间" width="170" />
              <el-table-column v-if="isOwner" label="操作" width="120" align="right">
                <template #default="{ row }">
                  <el-button link type="danger" size="small" @click="kick(row)">移出班级</el-button>
                </template>
              </el-table-column>
            </el-table>
            <el-empty v-if="!cls.members.length" description="暂无成员" />
          </div>
        </el-tab-pane>

        <el-tab-pane :label="`班级资料（${cls.materials.length}）`" name="materials">
          <div class="card card-pad">
            <div v-for="m in cls.materials" :key="m.id" class="material-row" @click="openMaterial(m)">
              <el-icon class="material-icon"><Document /></el-icon>
              <div class="grow">
                <div class="material-title">{{ m.title }}</div>
                <div class="muted small">{{ m.file_name || m.link_url || '班级资料' }}</div>
              </div>
              <span class="muted small">{{ formatDateTime(m.created_at) }}</span>
            </div>
            <el-empty v-if="!cls.materials.length" description="暂无班级资料">
              <el-button v-if="auth.hasPerm(['material:create'])" type="primary" @click="$router.push('/materials')">去上传资料</el-button>
            </el-empty>
          </div>
        </el-tab-pane>
      </el-tabs>

      <el-dialog v-model="editVisible" title="编辑班级" width="480px">
        <el-form label-position="top">
          <el-form-item label="班级名称">
            <el-input v-model="editForm.name" />
          </el-form-item>
          <el-form-item label="语种">
            <el-select v-model="editForm.language" style="width: 100%">
              <el-option v-for="l in LANGUAGES" :key="l" :label="l" :value="l" />
            </el-select>
          </el-form-item>
          <el-form-item label="班级介绍">
            <el-input v-model="editForm.description" type="textarea" :rows="3" />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="editVisible = false">取消</el-button>
          <el-button type="primary" :loading="saving" @click="save">保存</el-button>
        </template>
      </el-dialog>
    </template>
    <el-empty v-else-if="!loading" description="班级不存在">
      <el-button type="primary" @click="$router.push('/classes')">返回班级列表</el-button>
    </el-empty>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Document } from '@element-plus/icons-vue';
import { classApi, materialApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { LANGUAGES, avatarColor, formatDateTime, initials } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const loading = ref(true);
const cls = ref(null);
const tab = ref('members');
const editVisible = ref(false);
const saving = ref(false);
const editForm = reactive({ name: '', language: '英语', description: '' });

const isOwner = computed(() => cls.value?.teacher_id === auth.user?.id);

async function load() {
  loading.value = true;
  try {
    cls.value = await classApi.detail(route.params.id);
    Object.assign(editForm, { name: cls.value.name, language: cls.value.language, description: cls.value.description });
  } catch {
    cls.value = null;
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  try {
    await classApi.update(cls.value.id, { ...editForm });
    ElMessage.success('班级信息已更新');
    editVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function remove() {
  await ElMessageBox.confirm('解散后班级成员与资料关联将移除，确定继续吗？', '解散班级', { type: 'warning' });
  await classApi.remove(cls.value.id);
  ElMessage.success('班级已解散');
  router.push('/classes');
}

async function kick(row) {
  await ElMessageBox.confirm(`确定将 ${row.nickname} 移出班级吗？`, '移出成员', { type: 'warning' });
  await classApi.removeMember(cls.value.id, row.id);
  ElMessage.success('已移出');
  load();
}

async function openMaterial(m) {
  const res = await materialApi.download(m.id);
  if (!res.url) return ElMessage.warning('该资料暂无文件');
  window.open(res.url, '_blank');
}

onMounted(load);
</script>

<style scoped>
.head-card { display: flex; align-items: flex-start; justify-content: space-between; padding: 22px 26px; gap: 20px; flex-wrap: wrap; }
.head-left { display: flex; gap: 18px; }
.avatar { width: 64px; height: 64px; border-radius: 18px; color: #fff; display: grid; place-items: center; font-size: 26px; font-weight: 600; flex-shrink: 0; }
.title-row { display: flex; align-items: center; gap: 10px; }
.title-row h2 { font-size: 21px; }
.head-left p { margin: 8px 0 12px; font-size: 13px; max-width: 560px; line-height: 1.7; }
.meta-row { display: flex; gap: 20px; font-size: 12px; color: var(--ink-3); flex-wrap: wrap; }
.code { color: var(--brand); letter-spacing: 1px; }
.head-right { display: flex; align-items: center; gap: 26px; }
.big-stat { text-align: center; display: flex; flex-direction: column; }
.big-stat strong { font-size: 24px; }
.big-stat span { font-size: 12px; color: var(--ink-3); }
.owner-actions { display: flex; flex-direction: column; gap: 8px; }
.member { display: flex; align-items: center; gap: 10px; }
.member-name { font-size: 13px; font-weight: 600; }
.material-row { display: flex; align-items: center; gap: 12px; padding: 12px 8px; border-bottom: 1px dashed var(--line); cursor: pointer; }
.material-row:last-child { border-bottom: none; }
.material-row:hover { background: #fafbff; }
.material-icon { font-size: 18px; color: var(--brand); }
.material-title { font-size: 14px; font-weight: 500; }
</style>
