<template>
  <div class="page" v-loading="loading">
    <template v-if="post">
      <div class="layout">
        <div class="main-col">
          <div class="card card-pad detail">
            <div class="detail-head">
              <div class="badges">
                <span class="lang-badge">{{ post.language }}</span>
                <el-tag size="small" :color="categoryOf(post.category).color" effect="dark" style="border: none">
                  {{ categoryOf(post.category).label }}
                </el-tag>
                <el-tag v-if="post.is_top" size="small" type="danger" effect="plain">置顶</el-tag>
                <el-tag v-if="post.is_featured" size="small" type="warning" effect="plain">精华</el-tag>
                <el-tag v-if="post.status === 'hidden'" size="small" type="info">已下架</el-tag>
              </div>
              <h1 class="detail-title">{{ post.title }}</h1>
              <div class="detail-meta">
                <el-avatar :size="28" :style="{ background: avatarColor(post.author_name) }">
                  <img v-if="post.author_avatar" :src="post.author_avatar" alt="" />
                  <span v-else>{{ initials(post.author_name) }}</span>
                </el-avatar>
                <strong>{{ post.author_name }}</strong>
                <el-tag v-if="post.author_role" size="small" effect="plain" :type="post.author_role === '教师' ? 'warning' : post.author_role === '管理员' ? 'danger' : 'info'">
                  {{ post.author_role }}
                </el-tag>
                <span class="muted small">{{ formatDateTime(post.created_at) }}</span>
                <span class="muted small">· {{ post.view_count }} 次浏览</span>
              </div>
            </div>

            <div class="rich-text content" v-html="post.content"></div>

            <div class="tag-row">
              <span v-for="t in post.tags" :key="t.id" class="tag-chip" :style="{ color: t.color, borderColor: t.color + '55', background: t.color + '12' }">
                # {{ t.name }}
              </span>
            </div>

            <div class="action-row">
              <button class="big-action" :class="{ on: post.liked }" @click="toggleLike">
                <el-icon><component :is="post.liked ? 'StarFilled' : 'Star'" /></el-icon>
                {{ post.liked ? '已点赞' : '点赞' }} {{ post.like_count }}
              </button>
              <button class="big-action" :class="{ on: post.favorited }" @click="toggleFavorite">
                <el-icon><component :is="post.favorited ? 'CollectionTag' : 'Collection'" /></el-icon>
                {{ post.favorited ? '已收藏' : '收藏' }} {{ post.favorite_count }}
              </button>
              <button class="big-action" @click="copyLink">
                <el-icon><Link /></el-icon> 复制链接
              </button>
              <div class="grow"></div>
              <el-button v-if="isOwner || canManage" size="small" @click="$router.push(`/post/${post.id}/edit`)">编辑</el-button>
              <el-button v-if="canManage" size="small" type="warning" plain @click="audit('hidden')">下架</el-button>
              <el-button v-if="canManage" size="small" type="success" plain @click="audit('published')">恢复上架</el-button>
              <el-button v-if="isOwner || canManage" size="small" type="danger" plain @click="removePost">删除</el-button>
            </div>
          </div>

          <div class="card card-pad mt-16">
            <div class="comment-head">
              <h3>评论 <span class="muted">{{ comments.length }}</span></h3>
              <span class="muted small">友善交流，禁止广告与代写</span>
            </div>

            <div class="comment-editor">
              <el-avatar :size="34" :style="{ background: avatarColor(auth.user?.nickname) }">{{ initials(auth.user?.nickname) }}</el-avatar>
              <div class="grow">
                <el-input v-model="commentText" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="写下你的想法，或帮助同学解答问题…" />
                <div class="editor-foot">
                  <span class="muted small">含敏感内容的评论会进入人工审核</span>
                  <el-button type="primary" size="small" :loading="submitting" @click="submitComment()">发表评论</el-button>
                </div>
              </div>
            </div>

            <div v-if="!comments.length" class="empty">还没有评论，来抢沙发吧</div>
            <div v-for="c in comments" :key="c.id" class="comment">
              <el-avatar :size="34" :style="{ background: avatarColor(c.user_name) }">{{ initials(c.user_name) }}</el-avatar>
              <div class="grow">
                <div class="comment-top">
                  <strong>{{ c.user_name }}</strong>
                  <el-tag v-if="c.user_role && c.user_role !== '学生'" size="small" effect="plain" :type="c.user_role === '教师' ? 'warning' : 'danger'">{{ c.user_role }}</el-tag>
                  <span class="muted small">{{ timeAgo(c.created_at) }}</span>
                </div>
                <div class="comment-content">{{ c.content }}</div>
                <div class="comment-actions">
                  <button class="mini-act" :class="{ on: c.liked }" @click="likeComment(c)">
                    <el-icon><Star /></el-icon>{{ c.like_count || '赞' }}
                  </button>
                  <button class="mini-act" @click="replyTo = replyTo === c.id ? null : c.id">回复</button>
                  <button v-if="c.user_id === auth.user?.id || auth.hasPerm(['comment:delete'])" class="mini-act danger" @click="removeComment(c)">删除</button>
                </div>

                <div v-if="replyTo === c.id" class="reply-box">
                  <el-input v-model="replyText" size="small" placeholder="回复这条评论…" @keyup.enter="submitComment(c)" />
                  <el-button size="small" type="primary" :loading="submitting" @click="submitComment(c)">发送</el-button>
                </div>

                <div v-for="child in c.children" :key="child.id" class="sub-comment">
                  <el-avatar :size="24" :style="{ background: avatarColor(child.user_name) }">{{ initials(child.user_name) }}</el-avatar>
                  <div class="grow">
                    <div class="comment-top">
                      <strong>{{ child.user_name }}</strong>
                      <span class="muted small">{{ timeAgo(child.created_at) }}</span>
                    </div>
                    <div class="comment-content">{{ child.content }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside class="side-col">
          <div class="card card-pad">
            <div class="author-card">
              <el-avatar :size="52" :style="{ background: avatarColor(post.author_name) }">
                <img v-if="post.author_avatar" :src="post.author_avatar" alt="" />
                <span v-else>{{ initials(post.author_name) }}</span>
              </el-avatar>
              <div>
                <div class="author-name">{{ post.author_name }}</div>
                <div class="muted small">{{ post.author_role }} · {{ post.author_level }}</div>
              </div>
            </div>
            <p class="author-bio muted small">{{ post.author_bio || '这位同学还没有填写个人简介。' }}</p>
            <el-button
              v-if="post.author_id !== auth.user?.id && auth.hasPerm(['message:send'])"
              size="small"
              type="primary"
              plain
              style="width: 100%"
              @click="$router.push(`/messages?to=${post.author_id}`)"
            >
              发私信
            </el-button>
          </div>

          <div class="card card-pad mt-16">
            <h4 class="side-title">相关推荐</h4>
            <div v-for="r in related" :key="r.id" class="related" @click="$router.push(`/post/${r.id}`)">
              <span class="related-tag">{{ r.language }}</span>
              <span class="grow ellipsis">{{ r.title }}</span>
            </div>
            <div v-if="!related.length" class="muted small">暂无相关帖子</div>
          </div>
        </aside>
      </div>
    </template>
    <el-empty v-else-if="!loading" description="帖子不存在或已被删除">
      <el-button type="primary" @click="$router.push('/forum')">返回论坛</el-button>
    </el-empty>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { commentApi, postApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { avatarColor, categoryOf, formatDateTime, initials, timeAgo } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const loading = ref(true);
const post = ref(null);
const comments = ref([]);
const related = ref([]);
const commentText = ref('');
const replyText = ref('');
const replyTo = ref(null);
const submitting = ref(false);

const isOwner = computed(() => post.value?.author_id === auth.user?.id);
const canManage = computed(() => auth.hasPerm(['post:manage']));

async function loadPost() {
  loading.value = true;
  try {
    post.value = await postApi.detail(route.params.id);
    loadComments();
    postApi.list({ language: post.value.language, pageSize: 5 }).then((data) => {
      related.value = data.list.filter((p) => p.id !== post.value.id).slice(0, 5);
    });
  } catch {
    post.value = null;
  } finally {
    loading.value = false;
  }
}

async function loadComments() {
  const data = await commentApi.list(route.params.id);
  comments.value = data.list;
}

async function toggleLike() {
  const res = await postApi.like(post.value.id);
  post.value.liked = res.liked;
  post.value.like_count = res.likeCount;
}

async function toggleFavorite() {
  const res = await postApi.favorite(post.value.id);
  post.value.favorited = res.favorited;
  post.value.favorite_count = res.favoriteCount;
  ElMessage.success(res.favorited ? '已加入收藏' : '已取消收藏');
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(`${location.origin}/post/${post.value.id}`);
    ElMessage.success('链接已复制');
  } catch {
    ElMessage.info(`帖子链接：${location.origin}/post/${post.value.id}`);
  }
}

async function submitComment(parent) {
  const content = parent ? replyText.value : commentText.value;
  if (!content.trim()) return ElMessage.warning('请输入评论内容');
  submitting.value = true;
  try {
    const res = await commentApi.create({ postId: post.value.id, content, parentId: parent?.id });
    ElMessage.success('评论已提交');
    if (parent) {
      replyTo.value = null;
      replyText.value = '';
    } else {
      commentText.value = '';
    }
    if (res.status === 'approved') {
      post.value.comment_count += 1;
      loadComments();
    }
  } finally {
    submitting.value = false;
  }
}

async function likeComment(c) {
  const res = await commentApi.like(c.id);
  c.liked = res.liked;
  c.like_count = res.likeCount;
}

async function removeComment(c) {
  await ElMessageBox.confirm('确定删除这条评论吗？', '删除评论', { type: 'warning' });
  await commentApi.remove(c.id);
  ElMessage.success('已删除');
  loadComments();
}

async function removePost() {
  await ElMessageBox.confirm('删除后帖子将不再展示，确定继续吗？', '删除帖子', { type: 'warning' });
  await postApi.remove(post.value.id);
  ElMessage.success('帖子已删除');
  router.push('/forum');
}

async function audit(status) {
  await postApi.setStatus(post.value.id, status, status === 'hidden' ? '内容不符合社区规范' : '');
  ElMessage.success(status === 'hidden' ? '已下架' : '已恢复上架');
  loadPost();
}

watch(() => route.params.id, () => route.params.id && loadPost());
onMounted(loadPost);
</script>

<style scoped>
.layout { display: grid; grid-template-columns: 1fr 290px; gap: 20px; align-items: start; }
.detail-head { border-bottom: 1px solid var(--line); padding-bottom: 14px; }
.badges { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.lang-badge { font-size: 12px; padding: 2px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand); }
.detail-title { font-size: 25px; line-height: 1.45; letter-spacing: 0.2px; }
.detail-meta { display: flex; align-items: center; gap: 8px; margin-top: 14px; flex-wrap: wrap; font-size: 13px; }
.content { padding: 22px 0 8px; }
.tag-row { display: flex; gap: 8px; flex-wrap: wrap; padding-bottom: 16px; }
.tag-chip { font-size: 12px; padding: 2px 10px; border-radius: 999px; border: 1px solid; }

.action-row { display: flex; align-items: center; gap: 10px; padding-top: 14px; border-top: 1px dashed var(--line); flex-wrap: wrap; }
.big-action {
  display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--line);
  background: #fff; border-radius: 999px; padding: 7px 16px; cursor: pointer; font-size: 13px; color: var(--ink-2);
  transition: all 0.15s;
}
.big-action:hover { border-color: var(--brand); color: var(--brand); }
.big-action.on { background: var(--brand-soft); border-color: #c7c3f7; color: var(--brand); }

.comment-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.comment-head h3 { font-size: 16px; }
.comment-editor { display: flex; gap: 12px; padding-bottom: 18px; border-bottom: 1px solid var(--line); }
.editor-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.empty { text-align: center; color: var(--ink-3); padding: 26px 0; font-size: 13px; }
.comment { display: flex; gap: 12px; padding: 16px 0; border-bottom: 1px dashed var(--line); }
.comment:last-child { border-bottom: none; }
.comment-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.comment-content { font-size: 14px; line-height: 1.75; margin: 6px 0 6px; white-space: pre-wrap; word-break: break-word; }
.comment-actions { display: flex; gap: 12px; }
.mini-act { border: none; background: none; padding: 0; cursor: pointer; font-size: 12px; color: var(--ink-3); display: inline-flex; align-items: center; gap: 3px; }
.mini-act:hover { color: var(--brand); }
.mini-act.on { color: #f59e0b; }
.mini-act.danger:hover { color: #f56c6c; }
.reply-box { display: flex; gap: 8px; margin-top: 10px; }
.sub-comment { display: flex; gap: 8px; margin-top: 12px; padding: 10px 12px; background: #fafbff; border-radius: 10px; }

.side-col { position: sticky; top: 0; display: grid; gap: 0; }
.author-card { display: flex; align-items: center; gap: 12px; }
.author-name { font-size: 15px; font-weight: 600; }
.author-bio { margin: 12px 0; line-height: 1.7; }
.side-title { font-size: 14px; margin-bottom: 10px; }
.related { display: flex; align-items: center; gap: 8px; font-size: 13px; padding: 8px 0; cursor: pointer; color: var(--ink-2); }
.related:hover { color: var(--brand); }
.related-tag { font-size: 11px; background: #f2f3f8; padding: 1px 6px; border-radius: 4px; flex-shrink: 0; }

@media (max-width: 1080px) {
  .layout { grid-template-columns: 1fr; }
  .side-col { position: static; }
}
</style>
