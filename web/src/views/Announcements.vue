<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">平台公告</h2>
        <p class="page-sub">课程安排、活动通知与平台规则</p>
      </div>
    </div>

    <div v-loading="loading" class="list">
      <div v-for="a in list" :key="a.id" class="notice card" @click="$router.push(`/announcements/${a.id}`)">
        <div class="notice-main">
          <div class="notice-title">
            <el-tag v-if="a.is_top" size="small" type="danger" effect="dark" round>置顶</el-tag>
            <h3>{{ a.title }}</h3>
          </div>
          <p class="notice-summary">{{ a.summary }}</p>
          <div class="notice-meta">
            <span>{{ a.author_name }}</span>
            <span class="muted">·</span>
            <span class="muted">{{ formatDateTime(a.published_at || a.created_at) }}</span>
            <span class="muted">·</span>
            <span class="muted">{{ a.view_count }} 次浏览</span>
          </div>
        </div>
        <el-icon class="arrow"><ArrowRight /></el-icon>
      </div>
      <el-empty v-if="!loading && !list.length" description="暂无公告" />
    </div>

    <div class="pager" v-if="total > pageSize">
      <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next" background @current-change="load" />
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { ArrowRight } from '@element-plus/icons-vue';
import { announcementApi } from '@/api';
import { formatDateTime } from '@/utils/format';

const loading = ref(true);
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 8;

async function load() {
  loading.value = true;
  try {
    const data = await announcementApi.list({ page: page.value, pageSize });
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.list { display: grid; gap: 12px; }
.notice { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 22px; cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; }
.notice:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.notice-title { display: flex; align-items: center; gap: 8px; }
.notice-title h3 { font-size: 15.5px; }
.notice-summary { color: var(--ink-2); font-size: 13px; line-height: 1.7; margin: 8px 0 10px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.notice-meta { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--ink-2); }
.arrow { color: var(--ink-3); }
.pager { display: flex; justify-content: center; margin-top: 20px; }
</style>
