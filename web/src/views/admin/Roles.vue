<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">角色与权限</h2>
        <p class="page-sub">基于 RBAC 模型：用户 → 角色 → 权限点，权限变更后立即对相应角色生效</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="createVisible = true">新建角色</el-button>
    </div>

    <div class="role-layout">
      <aside class="card roles">
        <div
          v-for="r in roles"
          :key="r.id"
          class="role-item"
          :class="{ active: current?.id === r.id }"
          @click="select(r)"
        >
          <div class="role-top">
            <div class="role-icon" :class="r.code">{{ r.name.slice(0, 1) }}</div>
            <div class="grow">
              <div class="role-name">
                {{ r.name }}
                <el-tag v-if="r.built_in" size="small" effect="plain" type="info">内置</el-tag>
              </div>
              <div class="muted small">{{ r.code }} · {{ r.userCount }} 个用户</div>
            </div>
            <el-icon v-if="!r.built_in" class="del" @click.stop="removeRole(r)"><Delete /></el-icon>
          </div>
          <p class="role-desc">{{ r.description || '暂无描述' }}</p>
          <div class="role-meta">
            <span>{{ r.permissionCodes.length }} 个权限点</span>
          </div>
        </div>
      </aside>

      <section class="card perm-panel">
        <template v-if="current">
          <div class="panel-head">
            <div>
              <h3>{{ current.name }} 的权限配置</h3>
              <p class="muted small">
                {{ current.code === 'admin' ? '管理员为超级角色，默认拥有全部权限，不可修改' : '勾选后点击保存，该角色下所有用户将立即获得对应权限' }}
              </p>
            </div>
            <el-button type="primary" :disabled="current.code === 'admin'" :loading="saving" @click="save">保存权限</el-button>
          </div>

          <div v-for="group in permissionGroups" :key="group.module" class="perm-group">
            <div class="group-head">
              <strong>{{ group.module }}</strong>
              <el-button link type="primary" size="small" :disabled="current.code === 'admin'" @click="toggleGroup(group)">
                全选 / 取消
              </el-button>
            </div>
            <el-checkbox-group v-model="checked" :disabled="current.code === 'admin'">
              <el-checkbox v-for="p in group.items" :key="p.code" :value="p.code" class="perm-item">
                <span class="perm-name">{{ p.name }}</span>
                <code class="perm-code">{{ p.code }}</code>
              </el-checkbox>
            </el-checkbox-group>
          </div>
        </template>
        <el-empty v-else description="请选择左侧角色" />
      </section>
    </div>

    <el-dialog v-model="createVisible" title="新建角色" width="460px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="86px">
        <el-form-item label="角色标识" prop="code">
          <el-input v-model="form.code" placeholder="小写字母开头，如 assistant" />
        </el-form-item>
        <el-form-item label="角色名称" prop="name">
          <el-input v-model="form.name" placeholder="如 助教" />
        </el-form-item>
        <el-form-item label="角色描述">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="create">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Delete, Plus } from '@element-plus/icons-vue';
import { roleApi } from '@/api';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const roles = ref([]);
const permissionGroups = ref([]);
const current = ref(null);
const checked = ref([]);
const saving = ref(false);
const createVisible = ref(false);
const formRef = ref();
const form = reactive({ code: '', name: '', description: '' });
const rules = {
  code: [
    { required: true, message: '请输入角色标识', trigger: 'blur' },
    { pattern: /^[a-z][a-z0-9_]{1,19}$/, message: '小写字母开头，2-20 位', trigger: 'blur' },
  ],
  name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
};

async function load() {
  roles.value = await roleApi.list();
  if (!current.value) current.value = roles.value.find((r) => r.code === 'teacher') || roles.value[0];
  const perm = await roleApi.permissions();
  permissionGroups.value = perm.modules;
  syncChecked();
}

function syncChecked() {
  checked.value = [...(current.value?.permissionCodes || [])];
}

function select(role) {
  current.value = role;
  syncChecked();
}

function toggleGroup(group) {
  const codes = group.items.map((p) => p.code);
  const allChecked = codes.every((c) => checked.value.includes(c));
  checked.value = allChecked ? checked.value.filter((c) => !codes.includes(c)) : [...new Set([...checked.value, ...codes])];
}

async function save() {
  saving.value = true;
  try {
    await roleApi.assign(current.value.id, checked.value);
    ElMessage.success('权限已保存，重新登录后菜单会同步更新');
    await load();
    if (current.value.code === auth.primaryRole) auth.fetchProfile();
  } finally {
    saving.value = false;
  }
}

async function create() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  saving.value = true;
  try {
    await roleApi.create({ ...form });
    ElMessage.success('角色创建成功');
    createVisible.value = false;
    await load();
  } finally {
    saving.value = false;
  }
}

async function removeRole(role) {
  await ElMessageBox.confirm(`确定删除角色「${role.name}」吗？`, '删除角色', { type: 'warning' });
  await roleApi.remove(role.id);
  ElMessage.success('已删除');
  if (current.value?.id === role.id) current.value = null;
  await load();
}

onMounted(load);
</script>

<style scoped>
.role-layout { display: grid; grid-template-columns: 320px 1fr; gap: 16px; align-items: start; }
.roles { padding: 12px; display: grid; gap: 10px; }
.role-item { padding: 14px; border-radius: 12px; border: 1px solid transparent; cursor: pointer; transition: all 0.15s; }
.role-item:hover { background: #fafbff; }
.role-item.active { background: var(--brand-soft); border-color: #cdc9f7; }
.role-top { display: flex; align-items: center; gap: 10px; }
.role-icon { width: 38px; height: 38px; border-radius: 12px; color: #fff; display: grid; place-items: center; font-weight: 600; background: #64748b; }
.role-icon.admin { background: linear-gradient(135deg, #f87171, #dc2626); }
.role-icon.teacher { background: linear-gradient(135deg, #fbbf24, #d97706); }
.role-icon.student { background: linear-gradient(135deg, #60a5fa, #2563eb); }
.role-name { font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 6px; }
.role-desc { font-size: 12px; color: var(--ink-2); line-height: 1.6; margin: 10px 0 8px; }
.role-meta { font-size: 11px; color: var(--ink-3); }
.del { color: var(--ink-3); cursor: pointer; }
.del:hover { color: #f56c6c; }

.perm-panel { padding: 20px 24px 26px; }
.panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
.panel-head h3 { font-size: 16px; }
.panel-head p { margin: 6px 0 0; }
.perm-group { padding: 16px 0; border-bottom: 1px dashed var(--line); }
.perm-group:last-child { border-bottom: none; }
.group-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.group-head strong { font-size: 13.5px; }
.perm-item { width: 260px; margin-right: 0; }
.perm-name { font-size: 13px; }
.perm-code { font-size: 11px; color: var(--ink-3); margin-left: 6px; background: #f4f5fa; padding: 1px 6px; border-radius: 4px; }
@media (max-width: 1000px) {
  .role-layout { grid-template-columns: 1fr; }
  .perm-item { width: 100%; }
}
</style>
