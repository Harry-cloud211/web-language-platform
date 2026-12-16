<template>
  <div class="page">
    <div class="layout">
      <div class="main-col">
        <div class="toolbar card card-pad">
          <div class="toolbar-top">
            <el-input v-model="filters.keyword" placeholder="搜索帖子标题、内容、学习经验…" clearable :prefix-icon="Search" @keyup.enter="reload" @clear="reload" />
            <el-button type="primary" @click="reload">搜索</el-button>
            <el-button v-if="auth.hasPerm(['post:create'])" type="primary" plain :icon="EditPen" @click="$router.push('/post/create')">发帖</el-button>
          </div>
          <div class="toolbar-bottom">
            <el-radio-group v-model="filters.sort" size="small" @change="reload">
              <el-radio-button value="latest">最新</el-radio-button>
              <el-radio-button value="hot">最热</el-radio-button>
              <el-radio-button value="featured">精华</el-radio-button>
            </el-radio-group>
            <el-select v-model="filters.category" size="small" style="width: 130px" @change="reload">
              <el-option label="全部分类" value="all" />
              <el-option v-for="c in CATEGORIES" :key="c.value" :label="c.label" :value="c.value" />
            </el-select>
            <el-select v-model="filters.language" size="small" style="width: 120px" @change="reload">
              <el-option label="全部语种" value="all" />
              <el-option v-for="l in LANGUAGES" :key="l" :label="l" :value="l" />
            </el-select>
            <el-select v-model="filters.tagId" size="small" style="width: 150px" clearable placeholder="按标签筛选" @change="reload">
              <el-option v-for="t in tags" :key="t.id" :label="`# ${t.name}`" :value="t.id" />
            </el-select>
          </div>
        </div>

        <div v-loading="loading" class="list">
          <PostCard v-for="p in posts" :key="p.id" :post="p" />
          <el-empty v-if="!loading && !posts.length" description="还没有相关帖子，换个关键词试试" />
        </div>

        <div v-if="total > filters.pageSize" class="pager">
          <el-pagination
            v-model:current-page="filters.page"
            :page-size="filters.pageSize"
            :total="total"
            layout="prev, pager, next, total"
            background
            @current-change="load"
          />
        </div>
      </div>

      <aside class="side-col">
        <div class="card card-pad">
          <div class="side-head">
            <h4>平台公告</h4>
            <el-button link type="primary" size="small" @click="$router.push('/announcements')">全部</el-button>
          </div>
          <div v-for="a in notices" :key="a.id" class="notice-row" @click="$router.push(`/announcements/${a.id}`)">
            <span class="notice-dot"></span>
            <span class="grow ellipsis">{{ a.title }}</span>
          </div>
          <div v-if="!notices.length" class="muted small">暂无公告</div>
        </div>

        <div class="card card-pad mt-16">
          <div class="side-head"><h4>热门标签</h4></div>
          <div class="tag-cloud">
            <span
              v-for="t in tags.slice(0, 12)"
              :key="t.id"
              class="cloud-tag"
              :class="{ active: filters.tagId === t.id }"
              :style="{ color: t.color, borderColor: t.color + '66', background: t.color + '10' }"
              @click="pickTag(t.id)"
            >
              {{ t.name }} <em>{{ t.post_count }}</em>
            </span>
          </div>
        </div>

        <div class="card card-pad mt-16 ai-card">
          <h4>AI 学习助手</h4>
          <p class="muted small">语法辨析、词汇用法、句子拆解，随时提问。</p>
          <el-button type="primary" class="mt-8" style="width: 100%" @click="$router.push('/ai')">开始提问</el-button>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { EditPen, Search } from '@element-plus/icons-vue';
import PostCard from '@/components/PostCard.vue';
import { announcementApi, postApi, tagApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { CATEGORIES, LANGUAGES } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const loading = ref(false);
const posts = ref([]);
const tags = ref([]);
const notices = ref([]);
const total = ref(0);

const filters = reactive({
  keyword: route.query.keyword || '',
  category: route.query.category || 'all',
  language: route.query.language || 'all',
  tagId: route.query.tagId ? Number(route.query.tagId) : '',
  sort: 'latest',
  page: 1,
  pageSize: 8,
});

async function load() {
  loading.value = true;
  try {
    const data = await postApi.list({
      ...filters,
      tagId: filters.tagId || undefined,
      keyword: filters.keyword || undefined,
    });
    posts.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

function reload() {
  filters.page = 1;
  load();
  router.replace({
    path: '/forum',
    query: {
      keyword: filters.keyword || undefined,
      category: filters.category !== 'all' ? filters.category : undefined,
      tagId: filters.tagId || undefined,
    },
  });
}

function pickTag(id) {
  filters.tagId = filters.tagId === id ? '' : id;
  reload();
}

onMounted(async () => {
  await load();
  tagApi.list().then((data) => (tags.value = data));
  announcementApi.list({ pageSize: 3 }).then((data) => (notices.value = data.list));
});
</script>

<style scoped>
.layout { display: grid; grid-template-columns: 1fr 300px; gap: 20px; align-items: start; }
.toolbar { margin-bottom: 16px; }
.toolbar-top { display: flex; gap: 10px; }
.toolbar-bottom { display: flex; gap: 10px; margin-top: 12px; flex-wrap: wrap; }
.list { display: grid; gap: 12px; min-height: 120px; }
.pager { display: flex; justify-content: center; margin-top: 20px; }

.side-col { position: sticky; top: 0; }
.side-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.side-head h4 { font-size: 14px; }
.notice-row { display: flex; align-items: center; gap: 8px; font-size: 13px; padding: 7px 0; cursor: pointer; color: var(--ink-2); }
.notice-row:hover { color: var(--brand); }
.notice-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--brand); flex-shrink: 0; }

.tag-cloud { display: flex; flex-wrap: wrap; gap: 8px; }
.cloud-tag { font-size: 12px; padding: 3px 10px; border-radius: 999px; border: 1px solid; cursor: pointer; transition: transform 0.15s; }
.cloud-tag:hover { transform: translateY(-1px); }
.cloud-tag.active { box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.18); }
.cloud-tag em { font-style: normal; opacity: 0.6; margin-left: 2px; }

.ai-card { background: linear-gradient(140deg, #f5f3ff, #eefaf8); }
.ai-card h4 { font-size: 14px; margin-bottom: 6px; }

@media (max-width: 1080px) {
  .layout { grid-template-columns: 1fr; }
  .side-col { position: static; }
}
</style>
