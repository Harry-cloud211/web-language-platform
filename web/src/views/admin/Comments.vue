<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">评论审核</h2>
        <p class="page-sub">命中敏感词（广告、代写等）的评论会自动进入待审核队列</p>
      </div>
      <div class="stat-chips">
        <div class="stat-chip pending"><strong>{{ stats.pending }}</strong><span>待审核</span></div>
        <div class="stat-chip"><strong>{{ stats.approved }}</strong><span>已通过</span></div>
        <div class="stat-chip"><strong>{{ stats.rejected }}</strong><span>已驳回</span></div>
      </div>
    </div>

    <div class="card card-pad filters">
      <el-radio-group v-model="query.status" @change="reload">
        <el-radio-button value="pending">待审核</el-radio-button>
        <el-radio-button value="approved">已通过</el-radio-button>
        <el-radio-button value="rejected">已驳回</el-radio-button>
        <el-radio-button value="all">全部</el-radio-button>
      </el-radio-group>
      <el-input v-model="query.keyword" placeholder="搜索评论内容" clearable :prefix-icon="Search" style="width: 240px" @keyup.enter="reload" @clear="reload" />
      <div class="grow"></div>
      <el-button @click="reload">查询</el-button>
    </div>

    <div class="card mt-16">
      <el-table :data="list" v-loading="loading" style="width: 100%">
        <el-table-column label="评论内容" min-width="300">
          <template #default="{ row }">
            <div class="comment-text">{{ row.content }}</div>
            <div class="muted small">{{ row.user_name }}（{{ row.user_role }}） · {{ row.created_at }}</div>
          </template>
        </el-table-column>
        <el-table-column label="所属帖子" min-width="200">
          <template #default="{ row }">
            <el-link type="primary" @click="$router.push(`/post/${row.post_id}`)">{{ row.post_title }}</el-link>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag size="small" :type="{ pending: 'warning', approved: 'success', rejected: 'danger' }[row.status]" effect="light">
              {{ { pending: '待审核', approved: '已通过', rejected: '已驳回' }[row.status] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="审核备注" width="150">
          <template #default="{ row }">
            <span class="muted small">{{ row.audit_remark || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="right">
          <template #default="{ row }">
            <el-button v-if="row.status !== 'approved'" link type="success" size="small" @click="audit(row, 'approved')">通过</el-button>
            <el-button v-if="row.status !== 'rejected'" link type="warning" size="small" @click="audit(row, 'rejected', true)">驳回</el-button>
            <el-button link type="danger" size="small" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pager">
        <el-pagination v-model:current-page="query.page" :page-size="query.pageSize" :total="total" layout="total, prev, pager, next" background @current-change="load" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import { commentApi } from '@/api';

const loading = ref(true);
const list = ref([]);
const total = ref(0);
const stats = ref({ pending: 0, approved: 0, rejected: 0 });
const query = reactive({ status: 'pending', keyword: '', page: 1, pageSize: 10 });

async function load() {
  loading.value = true;
  try {
    const data = await commentApi.manage({ ...query, keyword: query.keyword || undefined });
    list.value = data.list;
    total.value = data.total;
    stats.value = data.stats;
  } finally {
    loading.value = false;
  }
}

function reload() {
  query.page = 1;
  load();
}

async function audit(row, status, askRemark = false) {
  let remark = '';
  if (askRemark) {
    const { value } = await ElMessageBox.prompt('请填写驳回理由（会通知作者）', '驳回评论', {
      inputValue: '内容含广告/代写信息，不符合社区规范',
      inputValidator: (v) => (v && v.trim() ? true : '请填写理由'),
    });
    remark = value;
  }
  await commentApi.audit(row.id, status, remark);
  ElMessage.success(status === 'approved' ? '已通过审核' : '已驳回');
  load();
}

async function remove(row) {
  await ElMessageBox.confirm('确定删除该评论吗？', '删除评论', { type: 'warning' });
  await commentApi.remove(row.id);
  ElMessage.success('已删除');
  load();
}

onMounted(load);
</script>

<style scoped>
.filters { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.comment-text { font-size: 13px; line-height: 1.7; margin-bottom: 4px; }
.pager { display: flex; justify-content: flex-end; padding: 14px 16px; }
.stat-chips { display: flex; gap: 10px; }
.stat-chip { padding: 8px 16px; border-radius: 12px; background: #fff; box-shadow: var(--shadow-sm); display: flex; align-items: baseline; gap: 6px; }
.stat-chip strong { font-size: 18px; }
.stat-chip span { font-size: 12px; color: var(--ink-3); }
.stat-chip.pending strong { color: #e6a23c; }
</style>
