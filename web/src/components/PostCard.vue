<template>
  <article class="post-card card" @click="$router.push(`/post/${post.id}`)">
    <div class="cover" :class="`c-${post.category}`">
      <span class="cover-lang">{{ post.language }}</span>
      <span class="cover-cat">{{ categoryOf(post.category).label }}</span>
    </div>

    <div class="body">
      <div class="head">
        <div class="badges">
          <el-tag v-if="post.is_top" size="small" type="danger" effect="dark" round>置顶</el-tag>
          <el-tag v-if="post.is_featured" size="small" type="warning" effect="dark" round>精华</el-tag>
          <el-tag v-if="post.status === 'hidden'" size="small" type="info" effect="plain">已下架</el-tag>
          <el-tag v-if="post.status === 'pending'" size="small" type="warning" effect="plain">待审核</el-tag>
        </div>
        <h3 class="title">
          <router-link :to="`/post/${post.id}`" @click.stop>{{ post.title }}</router-link>
        </h3>
        <p class="summary">{{ post.summary }}</p>
        <div class="tags">
          <span v-for="t in post.tags" :key="t.id" class="tag-chip" :style="{ color: t.color, borderColor: t.color + '55', background: t.color + '12' }">
            # {{ t.name }}
          </span>
        </div>
      </div>

      <div class="foot">
        <div class="author">
          <el-avatar :size="24" :style="{ background: avatarColor(post.author_name) }">
            <img v-if="post.author_avatar" :src="post.author_avatar" alt="" />
            <span v-else>{{ initials(post.author_name) }}</span>
          </el-avatar>
          <span class="author-name">{{ post.author_name }}</span>
          <el-tag v-if="post.author_role && post.author_role !== '学生'" size="small" effect="plain" :type="post.author_role === '教师' ? 'warning' : 'danger'">
            {{ post.author_role }}
          </el-tag>
          <span class="muted small">· {{ timeAgo(post.created_at) }}</span>
        </div>

        <div class="metrics" @click.stop>
          <span class="metric"><el-icon><View /></el-icon>{{ formatNumber(post.view_count) }}</span>
          <span class="metric"><el-icon><ChatLineRound /></el-icon>{{ post.comment_count }}</span>
          <button class="metric act" :class="{ on: post.liked }" @click.stop="toggleLike">
            <el-icon><component :is="post.liked ? 'StarFilled' : 'Star'" /></el-icon>{{ post.like_count }}
          </button>
          <button class="metric act" :class="{ on: post.favorited }" @click.stop="toggleFavorite">
            <el-icon><component :is="post.favorited ? 'CollectionTag' : 'Collection'" /></el-icon>
            {{ post.favorited ? '已收藏' : '收藏' }}
          </button>
        </div>
      </div>
    </div>
  </article>
</template>

<script setup>
import { ElMessage } from 'element-plus';
import { postApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { avatarColor, categoryOf, formatNumber, initials, timeAgo } from '@/utils/format';

const props = defineProps({ post: { type: Object, required: true } });
const emit = defineEmits(['changed']);
const auth = useAuthStore();

async function toggleLike() {
  const res = await postApi.like(props.post.id);
  props.post.liked = res.liked;
  props.post.like_count = res.likeCount;
  emit('changed', props.post);
}

async function toggleFavorite() {
  const res = await postApi.favorite(props.post.id);
  props.post.favorited = res.favorited;
  props.post.favorite_count = res.favoriteCount;
  ElMessage.success(res.favorited ? '已加入收藏' : '已取消收藏');
  emit('changed', props.post);
}
</script>

<style scoped>
.post-card { display: flex; gap: 16px; padding: 16px 18px; cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; }
.post-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }

.cover {
  width: 92px; height: 92px; border-radius: 12px; flex-shrink: 0; padding: 10px;
  display: flex; flex-direction: column; justify-content: space-between;
  color: #fff; position: relative; overflow: hidden;
}
.cover::after { content: ''; position: absolute; right: -18px; bottom: -18px; width: 62px; height: 62px; border-radius: 50%; background: rgba(255, 255, 255, 0.18); }
.c-discussion { background: linear-gradient(135deg, #60a5fa, #2563eb); }
.c-question { background: linear-gradient(135deg, #fbbf24, #ea580c); }
.c-experience { background: linear-gradient(135deg, #34d399, #0d9488); }
.c-resource { background: linear-gradient(135deg, #a78bfa, #6d28d9); }
.cover-lang { font-size: 11px; background: rgba(255, 255, 255, 0.22); padding: 2px 8px; border-radius: 999px; align-self: flex-start; }
.cover-cat { font-size: 13px; font-weight: 600; letter-spacing: 1px; }

.body { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; }
.badges { display: flex; gap: 6px; margin-bottom: 4px; }
.badges:empty { display: none; }
.title { font-size: 16px; line-height: 1.5; font-weight: 600; }
.title a { color: var(--ink); }
.title a:hover { color: var(--brand); }
.summary { color: var(--ink-2); font-size: 13px; line-height: 1.7; margin: 6px 0 8px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.tags { display: flex; gap: 6px; flex-wrap: wrap; }
.tag-chip { font-size: 11px; padding: 1px 8px; border-radius: 999px; border: 1px solid; }

.foot { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; gap: 10px; }
.author { display: flex; align-items: center; gap: 6px; min-width: 0; }
.author-name { font-size: 12px; color: var(--ink-2); max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.metrics { display: flex; align-items: center; gap: 14px; color: var(--ink-3); font-size: 12px; flex-shrink: 0; }
.metric { display: inline-flex; align-items: center; gap: 3px; }
.act { border: none; background: transparent; cursor: pointer; color: var(--ink-3); font-size: 12px; padding: 2px 4px; border-radius: 6px; }
.act:hover { background: #f4f5fb; color: var(--brand); }
.act.on { color: #f59e0b; }

@media (max-width: 720px) {
  .cover { display: none; }
}
</style>
