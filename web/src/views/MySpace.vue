<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">我的空间</h2>
        <p class="page-sub">管理你发布的帖子与收藏的学习内容</p>
      </div>
      <el-button v-if="auth.hasPerm(['post:create'])" type="primary" :icon="EditPen" @click="$router.push('/post/create')">发布新帖</el-button>
    </div>

    <div class="summary">
      <div class="summary-item card">
        <span class="label">我的帖子</span>
        <strong>{{ myPosts.length }}</strong>
      </div>
      <div class="summary-item card">
        <span class="label">我的收藏</span>
        <strong>{{ favorites.length }}</strong>
      </div>
      <div class="summary-item card">
        <span class="label">累计浏览</span>
        <strong>{{ formatNumber(totalViews) }}</strong>
      </div>
      <div class="summary-item card">
        <span class="label">累计获赞</span>
        <strong>{{ formatNumber(totalLikes) }}</strong>
      </div>
    </div>

    <el-tabs v-model="tab" class="mt-16">
      <el-tab-pane label="我的帖子" name="posts">
        <div v-loading="loading" class="list">
          <div v-for="p in myPosts" :key="p.id" class="wrap">
            <PostCard :post="p" />
            <div class="manage">
              <el-button size="small" @click="$router.push(`/post/${p.id}/edit`)">编辑</el-button>
              <el-button size="small" type="danger" plain @click="remove(p)">删除</el-button>
            </div>
          </div>
          <el-empty v-if="!loading && !myPosts.length" description="还没有发布帖子">
            <el-button type="primary" @click="$router.push('/post/create')">去发布</el-button>
          </el-empty>
        </div>
      </el-tab-pane>

      <el-tab-pane label="我的收藏" name="favorites">
        <div v-loading="loading" class="list">
          <PostCard v-for="p in favorites" :key="p.id" :post="p" @changed="reloadFavorites" />
          <el-empty v-if="!loading && !favorites.length" description="还没有收藏内容，去论坛看看" />
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { EditPen } from '@element-plus/icons-vue';
import PostCard from '@/components/PostCard.vue';
import { postApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { formatNumber } from '@/utils/format';

const auth = useAuthStore();
const loading = ref(true);
const tab = ref('posts');
const myPosts = ref([]);
const favorites = ref([]);

const totalViews = computed(() => myPosts.value.reduce((sum, p) => sum + Number(p.view_count || 0), 0));
const totalLikes = computed(() => myPosts.value.reduce((sum, p) => sum + Number(p.like_count || 0), 0));

async function load() {
  loading.value = true;
  try {
    const [mine, favs] = await Promise.all([postApi.mine(), postApi.favorites()]);
    myPosts.value = mine.list;
    favorites.value = favs;
  } finally {
    loading.value = false;
  }
}

async function reloadFavorites() {
  favorites.value = await postApi.favorites();
}

async function remove(p) {
  await ElMessageBox.confirm(`确定删除《${p.title}》吗？`, '删除帖子', { type: 'warning' });
  await postApi.remove(p.id);
  ElMessage.success('已删除');
  myPosts.value = myPosts.value.filter((x) => x.id !== p.id);
}

onMounted(load);
</script>

<style scoped>
.summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.summary-item { padding: 16px 18px; display: flex; flex-direction: column; gap: 6px; }
.summary-item .label { font-size: 12px; color: var(--ink-3); }
.summary-item strong { font-size: 24px; }
.list { display: grid; gap: 14px; }
.wrap { position: relative; }
.manage { display: flex; justify-content: flex-end; gap: 8px; margin-top: -6px; padding-right: 4px; }
@media (max-width: 900px) { .summary { grid-template-columns: repeat(2, 1fr); } }
</style>
