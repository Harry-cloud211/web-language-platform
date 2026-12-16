<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">帖子管理</h2>
        <p class="page-sub">审核、置顶、下架与删除平台内的交流帖子</p>
      </div>
    </div>

    <div class="card card-pad filters">
      <el-input v-model="query.keyword" placeholder="搜索标题" clearable :prefix-icon="Search" style="width: 240px" @keyup.enter="reload" @clear="reload" />
      <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 140px" @change="reload">
        <el-option label="已发布" value="published" />
        <el-option label="待审核" value="pending" />
        <el-option label="已下架" value="hidden" />
        <el-option label="已删除" value="deleted" />
      </el-select>
      <el-select v-model="query.language" placeholder="全部语种" clearable style="width: 130px" @change="reload">
        <el-option v-for="l in LANGUAGES" :key="l" :label="l" :value="l" />
      </el-select>
      <div class="grow"></div>
      <span class="muted small">共 {{ total }} 篇</span>
      <el-button @click="reload">查询</el-button>
    </div>

    <div class="card mt-16">
      <el-table :data="list" v-loading="loading" style="width: 100%">
        <el-table-column label="帖子" min-width="300">
          <template #default="{ row }">
            <div class="post-cell" @click="$router.push(`/post/${row.id}`)">
              <div class="post-title">
                <el-tag v-if="row.is_top" size="small" type="danger" effect="plain">置顶</el-tag>
                <el-tag v-if="row.is_featured" size="small" type="warning" effect="plain">精华</el-tag>
                <span>{{ row.title }}</span>
              </div>
              <div class="muted small">
                {{ row.author_name }} · {{ row.language }} · {{ categoryOf(row.category).label }} · {{ row.created_at }}
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="数据" width="170">
          <template #default="{ row }">
            <div class="muted small">{{ row.view_count }} 浏览 / {{ row.like_count }} 赞</div>
            <div class="muted small">{{ row.comment_count }} 评论 / {{ row.favorite_count }} 收藏</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag size="small" :type="statusType(row.status)" effect="light">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="推荐位" width="130">
          <template #default="{ row }">
            <el-checkbox :model-value="!!row.is_top" :disabled="row.status === 'deleted'" @change="(v) => setTop(row, { isTop: v })">置顶</el-checkbox>
            <el-checkbox :model-value="!!row.is_featured" :disabled="row.status === 'deleted'" @change="(v) => setTop(row, { isFeatured: v })">精华</el-checkbox>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="170" align="right">
          <template #default="{ row }">
            <el-button v-if="row.status !== 'hidden'" link type="warning" size="small" @click="audit(row, 'hidden')">下架</el-button>
            <el-button v-else link type="success" size="small" @click="audit(row, 'published')">恢复</el-button>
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
import { postApi } from '@/api';
import { LANGUAGES, categoryOf } from '@/utils/format';

const loading = ref(true);
const list = ref([]);
const total = ref(0);
const query = reactive({ keyword: '', status: '', language: '', page: 1, pageSize: 10 });

const statusLabel = (s) => ({ published: '已发布', pending: '待审核', hidden: '已下架', deleted: '已删除' }[s] || s);
const statusType = (s) => ({ published: 'success', pending: 'warning', hidden: 'info', deleted: 'danger' }[s] || 'info');

async function load() {
  loading.value = true;
  try {
    const data = await postApi.list({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      status: query.status || 'published',
      language: query.language || undefined,
    });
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

async function setTop(row, payload) {
  await postApi.setTop(row.id, payload);
  ElMessage.success('推荐位已更新');
  load();
}

async function audit(row, status) {
  const remark = status === 'hidden' ? '内容不符合社区规范' : '';
  await postApi.setStatus(row.id, status, remark);
  ElMessage.success(status === 'hidden' ? '已下架' : '已恢复上架');
  load();
}

async function remove(row) {
  await ElMessageBox.confirm(`确定删除《${row.title}》吗？`, '删除帖子', { type: 'warning' });
  await postApi.remove(row.id);
  ElMessage.success('已删除');
  load();
}

onMounted(load);
</script>

<style scoped>
.filters { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.post-cell { cursor: pointer; }
.post-title { display: flex; align-items: center; gap: 6px; font-size: 13.5px; font-weight: 600; margin-bottom: 4px; }
.post-title:hover { color: var(--brand); }
.pager { display: flex; justify-content: flex-end; padding: 14px 16px; }
</style>
