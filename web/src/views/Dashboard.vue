<template>
  <div class="page">
    <div class="hero card">
      <div class="hero-text">
        <p class="hello">{{ greeting }}，{{ auth.user?.nickname }}</p>
        <h2>{{ heroTitle }}</h2>
        <p class="hero-sub">{{ heroSub }}</p>
        <div class="hero-actions">
          <el-button type="primary" @click="router.push('/forum')">进入学习论坛</el-button>
          <el-button v-if="auth.hasPerm(['ai:use'])" plain @click="router.push('/ai')">打开 AI 助手</el-button>
          <el-button v-if="auth.hasPerm(['post:create'])" plain @click="router.push('/post/create')">发布学习帖</el-button>
        </div>
      </div>
      <div class="hero-side">
        <div class="ring">
          <span class="ring-value">{{ stats.cards?.[0]?.value ?? 0 }}</span>
          <span class="ring-label">{{ stats.cards?.[0]?.label ?? '数据' }}</span>
        </div>
      </div>
    </div>

    <div class="stat-grid" v-loading="loading">
      <div v-for="c in stats.cards" :key="c.label" class="stat-card card">
        <div class="stat-label">{{ c.label }}</div>
        <div class="stat-value">{{ formatNumber(c.value) }}</div>
        <div class="stat-hint">{{ c.hint }}</div>
      </div>
    </div>

    <!-- 管理员视图 -->
    <template v-if="role === 'admin'">
      <div class="row-2 mt-16">
        <div class="card card-pad">
          <div class="section-head">
            <h3>近 14 天内容走势</h3>
            <el-button link type="primary" @click="router.push('/admin/stats')">查看完整报表</el-button>
          </div>
          <div ref="trendRef" class="chart"></div>
        </div>
        <div class="card card-pad">
          <div class="section-head">
            <h3>待审核评论</h3>
            <el-button link type="primary" @click="router.push('/admin/comments')">去审核</el-button>
          </div>
          <div v-if="!stats.pendingComments?.length" class="empty">暂无待审核评论</div>
          <div v-for="c in stats.pendingComments" :key="c.id" class="pending-item">
            <div class="pending-content">{{ c.content }}</div>
            <div class="pending-meta">
              <span>{{ c.user_name }}</span>
              <span class="muted"> · {{ c.post_title }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card card-pad mt-16">
        <div class="section-head">
          <h3>最新注册用户</h3>
          <el-button link type="primary" @click="router.push('/admin/users')">用户管理</el-button>
        </div>
        <div class="user-grid">
          <div v-for="u in stats.latestUsers" :key="u.id" class="mini-user">
            <el-avatar :size="34" :style="{ background: avatarColor(u.nickname) }">{{ initials(u.nickname) }}</el-avatar>
            <div class="grow">
              <div class="mini-name">{{ u.nickname }}</div>
              <div class="muted small">{{ u.role_name }} · {{ timeAgo(u.created_at) }}</div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- 教师视图 -->
    <template v-else-if="role === 'teacher'">
      <div class="row-2 mt-16">
        <div class="card card-pad">
          <div class="section-head">
            <h3>等待解答的问题</h3>
            <el-button link type="primary" @click="router.push({ path: '/forum', query: { category: 'question' } })">更多提问</el-button>
          </div>
          <div v-if="!stats.questions?.length" class="empty">暂无待解答问题</div>
          <div v-for="q in stats.questions" :key="q.id" class="list-row" @click="router.push(`/post/${q.id}`)">
            <el-tag size="small" type="warning" effect="plain">提问</el-tag>
            <span class="grow ellipsis">{{ q.title }}</span>
            <span class="muted small nowrap">{{ q.comment_count }} 回复 · {{ timeAgo(q.created_at) }}</span>
          </div>
        </div>
        <div class="card card-pad">
          <div class="section-head">
            <h3>我上传的资料</h3>
            <el-button link type="primary" @click="router.push('/materials')">资料管理</el-button>
          </div>
          <div v-if="!stats.materials?.length" class="empty">还没有上传资料</div>
          <div v-for="m in stats.materials" :key="m.id" class="list-row" @click="router.push('/materials')">
            <el-icon><Document /></el-icon>
            <span class="grow ellipsis">{{ m.title }}</span>
            <span class="muted small nowrap">{{ m.download_count }} 次下载</span>
          </div>
        </div>
      </div>
    </template>

    <!-- 学生视图 -->
    <template v-else>
      <div class="row-2 mt-16">
        <div class="card card-pad">
          <div class="section-head">
            <h3>我的帖子</h3>
            <el-button link type="primary" @click="router.push('/my')">我的空间</el-button>
          </div>
          <div v-if="!stats.myPosts?.length" class="empty">还没有发布帖子，去论坛分享第一条学习心得吧</div>
          <div v-for="p in stats.myPosts" :key="p.id" class="list-row" @click="router.push(`/post/${p.id}`)">
            <span class="grow ellipsis">{{ p.title }}</span>
            <span class="muted small nowrap">{{ p.view_count }} 浏览 · {{ p.comment_count }} 评论</span>
          </div>
        </div>
        <div class="card card-pad">
          <div class="section-head">
            <h3>为你推荐</h3>
            <el-button link type="primary" @click="router.push('/forum')">发现更多</el-button>
          </div>
          <div v-if="!stats.recommend?.length" class="empty">暂无推荐内容</div>
          <div v-for="p in stats.recommend" :key="p.id" class="list-row" @click="router.push(`/post/${p.id}`)">
            <span class="tag-dot">{{ p.language }}</span>
            <span class="grow ellipsis">{{ p.title }}</span>
            <span class="muted small nowrap">{{ p.like_count }} 赞</span>
          </div>
        </div>
      </div>
      <div class="card card-pad mt-16">
        <div class="section-head">
          <h3>最新学习资料</h3>
          <el-button link type="primary" @click="router.push('/materials')">全部资料</el-button>
        </div>
        <div class="material-grid">
          <div v-for="m in stats.materials" :key="m.id" class="material-mini" @click="router.push('/materials')">
            <div class="material-mini-top">
              <el-tag size="small" effect="plain">{{ m.language }}</el-tag>
              <span class="muted small">{{ m.download_count }} 次下载</span>
            </div>
            <div class="material-mini-title">{{ m.title }}</div>
            <div class="muted small">{{ m.teacher_name }}</div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import * as echarts from 'echarts';
import { Document } from '@element-plus/icons-vue';
import { statsApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { avatarColor, formatNumber, initials, timeAgo } from '@/utils/format';

const router = useRouter();
const auth = useAuthStore();
const loading = ref(true);
const stats = ref({ cards: [] });
const trendRef = ref(null);
let chart = null;

const role = computed(() => (auth.primaryRole === 'admin' ? 'admin' : auth.primaryRole));
const greeting = computed(() => {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
});
const heroTitle = computed(
  () =>
    ({
      admin: '平台运营一目了然',
      teacher: '今天也一起帮学生解决问题',
      student: '持续输入，才有稳定输出',
    }[role.value] || '欢迎回来'),
);
const heroSub = computed(
  () =>
    ({
      admin: '管理用户与权限、审核评论、发布公告，并通过统计图表掌握平台活跃度。',
      teacher: '发布学习资料、解答学生提问、接收私信咨询，并可管理你的班级成员。',
      student: '发布学习帖、参与讨论、加入班级、使用 AI 助手解决语法与词汇疑问。',
    }[role.value] || ''),
);

function renderTrend(trend) {
  if (!trendRef.value || !trend) return;
  chart = chart || echarts.init(trendRef.value);
  chart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['发帖量', '浏览量'], right: 0, top: 0, itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 12 } },
    grid: { left: 8, right: 8, top: 36, bottom: 0, containLabel: true },
    xAxis: {
      type: 'category',
      data: trend.dates.map((d) => d.slice(5)),
      axisLine: { lineStyle: { color: '#e8eaf1' } },
      axisLabel: { color: '#8a91a0', fontSize: 11 },
    },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#f1f2f7' } }, axisLabel: { color: '#8a91a0', fontSize: 11 } },
    series: [
      {
        name: '发帖量',
        type: 'line',
        smooth: true,
        data: trend.posts,
        itemStyle: { color: '#4f46e5' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(79,70,229,0.24)' },
            { offset: 1, color: 'rgba(79,70,229,0.02)' },
          ]),
        },
      },
      {
        name: '浏览量',
        type: 'line',
        smooth: true,
        data: trend.views,
        itemStyle: { color: '#0d9488' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(13,148,136,0.2)' },
            { offset: 1, color: 'rgba(13,148,136,0.02)' },
          ]),
        },
      },
    ],
  });
}

onMounted(async () => {
  try {
    stats.value = await statsApi.dashboard();
    if (role.value === 'admin' && auth.hasPerm(['stats:view'])) {
      const overview = await statsApi.overview(14);
      await nextTick();
      renderTrend(overview.trend);
    }
  } finally {
    loading.value = false;
  }
  window.addEventListener('resize', () => chart?.resize());
});
</script>

<style scoped>
.hero {
  display: flex; align-items: center; justify-content: space-between; gap: 24px;
  padding: 26px 30px; overflow: hidden; position: relative;
  background: linear-gradient(120deg, #ffffff 0%, #f6f6ff 55%, #eef7f6 100%);
}
.hero-text .hello { margin: 0 0 6px; color: var(--ink-3); font-size: 13px; }
.hero-text h2 { font-size: 24px; letter-spacing: 0.4px; }
.hero-sub { color: var(--ink-2); font-size: 13px; margin: 10px 0 0; max-width: 640px; line-height: 1.7; }
.hero-actions { display: flex; gap: 10px; margin-top: 18px; flex-wrap: wrap; }
.hero-side { flex-shrink: 0; }
.ring {
  width: 130px; height: 130px; border-radius: 50%; display: grid; place-items: center; text-align: center;
  background: conic-gradient(from 200deg, #6366f1, #0d9488, #6366f1);
  box-shadow: 0 10px 24px rgba(79, 70, 229, 0.22);
  position: relative;
}
.ring::before { content: ''; position: absolute; inset: 9px; border-radius: 50%; background: #fff; }
.ring-value { position: relative; font-size: 28px; font-weight: 700; color: var(--brand); line-height: 1; }
.ring-label { position: absolute; bottom: 34px; font-size: 11px; color: var(--ink-3); }

.stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 16px; }
.stat-card { padding: 18px 20px; }
.stat-label { font-size: 13px; color: var(--ink-3); }
.stat-value { font-size: 26px; font-weight: 700; margin-top: 8px; letter-spacing: 0.5px; }
.stat-hint { font-size: 12px; color: var(--ink-3); margin-top: 4px; }

.row-2 { display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; }
.section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.section-head h3 { font-size: 15px; }
.chart { height: 260px; }
.empty { color: var(--ink-3); font-size: 13px; padding: 18px 0; text-align: center; }

.pending-item { padding: 10px 0; border-bottom: 1px dashed var(--line); }
.pending-item:last-child { border-bottom: none; }
.pending-content { font-size: 13px; line-height: 1.6; }
.pending-meta { font-size: 12px; color: var(--ink-3); margin-top: 4px; }

.list-row { display: flex; align-items: center; gap: 10px; padding: 10px 8px; border-radius: 10px; cursor: pointer; font-size: 13px; }
.list-row:hover { background: #f7f8fc; }

.user-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.mini-user { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: #fafbff; }
.mini-name { font-size: 13px; font-weight: 600; }

.material-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.material-mini { padding: 14px; border-radius: 12px; background: #fafbff; cursor: pointer; transition: transform 0.15s; }
.material-mini:hover { transform: translateY(-2px); box-shadow: var(--shadow-sm); }
.material-mini-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.material-mini-title { font-size: 13px; font-weight: 600; line-height: 1.5; margin-bottom: 6px; }

@media (max-width: 1100px) {
  .stat-grid { grid-template-columns: repeat(2, 1fr); }
  .row-2 { grid-template-columns: 1fr; }
  .user-grid, .material-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
