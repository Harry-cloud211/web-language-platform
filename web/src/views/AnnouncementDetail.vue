<template>
  <div class="page" v-loading="loading">
    <template v-if="item">
      <el-button link :icon="ArrowLeft" @click="$router.push('/announcements')">返回公告列表</el-button>
      <article class="card article">
        <h1>{{ item.title }}</h1>
        <div class="meta">
          <span>发布者：{{ item.author_name }}</span>
          <span>·</span>
          <span>{{ formatDateTime(item.published_at || item.created_at) }}</span>
          <span>·</span>
          <span>{{ item.view_count }} 次浏览</span>
        </div>
        <div class="rich-text" v-html="item.content"></div>
      </article>
    </template>
    <el-empty v-else-if="!loading" description="公告不存在" />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft } from '@element-plus/icons-vue';
import { announcementApi } from '@/api';
import { formatDateTime } from '@/utils/format';

const route = useRoute();
const loading = ref(true);
const item = ref(null);

onMounted(async () => {
  try {
    item.value = await announcementApi.detail(route.params.id);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.article { margin-top: 14px; padding: 32px 40px 40px; }
.article h1 { font-size: 26px; line-height: 1.5; }
.meta { display: flex; gap: 8px; font-size: 12px; color: var(--ink-3); margin: 14px 0 24px; padding-bottom: 18px; border-bottom: 1px solid var(--line); }
</style>
