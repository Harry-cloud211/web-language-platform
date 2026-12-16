<template>
  <div class="page" v-loading="loading">
    <div class="page-head">
      <div>
        <h2 class="page-title">数据统计</h2>
        <p class="page-sub">浏览量、互动量、发帖热词与内容分布，数据实时读取自业务表</p>
      </div>
      <el-radio-group v-model="days" size="small" @change="load">
        <el-radio-button :value="7">近 7 天</el-radio-button>
        <el-radio-button :value="14">近 14 天</el-radio-button>
        <el-radio-button :value="30">近 30 天</el-radio-button>
      </el-radio-group>
    </div>

    <div class="stat-grid">
      <div class="stat-card card">
        <div class="stat-label">注册用户</div>
        <div class="stat-value">{{ data.cards?.users }}</div>
        <div class="stat-hint">学生 {{ data.cards?.students }} · 教师 {{ data.cards?.teachers }}</div>
      </div>
      <div class="stat-card card">
        <div class="stat-label">已发布帖子</div>
        <div class="stat-value">{{ data.cards?.posts }}</div>
        <div class="stat-hint">今日新增 {{ data.cards?.todayPosts }}</div>
      </div>
      <div class="stat-card card">
        <div class="stat-label">累计浏览量</div>
        <div class="stat-value">{{ data.cards?.views }}</div>
        <div class="stat-hint">今日 {{ data.cards?.todayViews }} 次</div>
      </div>
      <div class="stat-card card">
        <div class="stat-label">互动总量</div>
        <div class="stat-value">{{ (data.cards?.likes || 0) + (data.cards?.comments || 0) + (data.cards?.favorites || 0) }}</div>
        <div class="stat-hint">赞 {{ data.cards?.likes }} · 评 {{ data.cards?.comments }} · 藏 {{ data.cards?.favorites }}</div>
      </div>
      <div class="stat-card card highlight">
        <div class="stat-label">待审核评论</div>
        <div class="stat-value">{{ data.cards?.pendingComments }}</div>
        <el-button link type="primary" size="small" @click="$router.push('/admin/comments')">立即处理</el-button>
      </div>
    </div>

    <div class="card card-pad mt-16">
      <div class="chart-head">
        <h3>内容与浏览趋势</h3>
        <span class="muted small">发帖量 / 评论量 / 浏览量（按天）</span>
      </div>
      <div ref="trendRef" class="chart-lg"></div>
    </div>

    <div class="grid-2 mt-16">
      <div class="card card-pad">
        <div class="chart-head"><h3>帖子分类分布</h3></div>
        <div ref="categoryRef" class="chart-md"></div>
      </div>
      <div class="card card-pad">
        <div class="chart-head"><h3>用户角色分布</h3></div>
        <div ref="roleRef" class="chart-md"></div>
      </div>
    </div>

    <div class="grid-2 mt-16">
      <div class="card card-pad">
        <div class="chart-head">
          <h3>发帖热词 TOP 12</h3>
          <span class="muted small">标签权重 + 标题分词统计</span>
        </div>
        <div ref="hotRef" class="chart-md"></div>
      </div>
      <div class="card card-pad">
        <div class="chart-head"><h3>各语种发帖量</h3></div>
        <div ref="langRef" class="chart-md"></div>
      </div>
    </div>

    <div class="card mt-16">
      <div class="card-pad chart-head">
        <h3>热门帖子 TOP 8</h3>
        <span class="muted small">综合热度 = 浏览 × 0.3 + 点赞 × 3 + 评论 × 5 + 收藏 × 2</span>
      </div>
      <el-table :data="data.topPosts" style="width: 100%">
        <el-table-column type="index" label="#" width="60" />
        <el-table-column label="标题" min-width="300">
          <template #default="{ row }">
            <el-link type="primary" @click="$router.push(`/post/${row.id}`)">{{ row.title }}</el-link>
            <div class="muted small">{{ row.author_name }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="view_count" label="浏览" width="90" align="center" />
        <el-table-column prop="like_count" label="点赞" width="90" align="center" />
        <el-table-column prop="comment_count" label="评论" width="90" align="center" />
        <el-table-column prop="favorite_count" label="收藏" width="90" align="center" />
      </el-table>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import * as echarts from 'echarts';
import { statsApi } from '@/api';

const loading = ref(true);
const days = ref(14);
const data = ref({ cards: {}, trend: null, topPosts: [] });
const trendRef = ref();
const categoryRef = ref();
const roleRef = ref();
const hotRef = ref();
const langRef = ref();
const charts = [];

const PALETTE = ['#4f46e5', '#0d9488', '#f59e0b', '#ef4444', '#8b5cf6', '#0ea5e9', '#22c55e', '#ec4899'];

function init(el, option) {
  if (!el) return;
  const chart = echarts.init(el);
  chart.setOption(option);
  charts.push(chart);
  return chart;
}

function lineOption(trend) {
  return {
    color: PALETTE,
    tooltip: { trigger: 'axis' },
    legend: { data: ['发帖量', '评论量', '浏览量'], top: 0, right: 0, itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 12 } },
    grid: { left: 10, right: 12, top: 40, bottom: 6, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trend.dates.map((d) => d.slice(5)),
      axisLine: { lineStyle: { color: '#e8eaf1' } },
      axisLabel: { color: '#8a91a0', fontSize: 11 },
    },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#f1f2f7' } }, axisLabel: { color: '#8a91a0', fontSize: 11 } },
    series: [
      { name: '发帖量', type: 'line', smooth: true, symbolSize: 5, data: trend.posts, areaStyle: { opacity: 0.12 } },
      { name: '评论量', type: 'line', smooth: true, symbolSize: 5, data: trend.comments, areaStyle: { opacity: 0.1 } },
      { name: '浏览量', type: 'line', smooth: true, symbolSize: 5, data: trend.views, areaStyle: { opacity: 0.08 } },
    ],
  };
}

function pieOption(list, title) {
  return {
    color: PALETTE,
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 12 } },
    series: [
      {
        name: title,
        type: 'pie',
        radius: ['46%', '68%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 6 },
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 13, fontWeight: 600, formatter: '{b}\n{c}' } },
        data: list,
      },
    ],
  };
}

function hotOption(list) {
  const items = [...list].reverse();
  return {
    color: ['#4f46e5'],
    grid: { left: 10, right: 30, top: 10, bottom: 6, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: { type: 'value', splitLine: { lineStyle: { color: '#f1f2f7' } }, axisLabel: { color: '#8a91a0', fontSize: 11 } },
    yAxis: {
      type: 'category',
      data: items.map((i) => i.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#4b5563', fontSize: 11 },
    },
    series: [
      {
        type: 'bar',
        data: items.map((i) => i.value),
        barWidth: 12,
        itemStyle: {
          borderRadius: [0, 6, 6, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#a5b4fc' },
            { offset: 1, color: '#4f46e5' },
          ]),
        },
      },
    ],
  };
}

function langOption(list) {
  return {
    color: ['#0d9488'],
    grid: { left: 10, right: 18, top: 20, bottom: 6, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: { type: 'category', data: list.map((i) => i.name), axisLine: { lineStyle: { color: '#e8eaf1' } }, axisLabel: { color: '#8a91a0', fontSize: 11 } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#f1f2f7' } }, axisLabel: { color: '#8a91a0', fontSize: 11 } },
    series: [
      {
        type: 'bar',
        data: list.map((i) => i.value),
        barWidth: 26,
        itemStyle: {
          borderRadius: [8, 8, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#2dd4bf' },
            { offset: 1, color: '#0d9488' },
          ]),
        },
      },
    ],
  };
}

async function load() {
  loading.value = true;
  try {
    data.value = await statsApi.overview(days.value);
    await nextTick();
    charts.forEach((c) => c.dispose());
    charts.length = 0;
    init(trendRef.value, lineOption(data.value.trend));
    init(categoryRef.value, pieOption(data.value.categoryDistribution, '分类分布'));
    init(roleRef.value, pieOption(data.value.roleDistribution, '角色分布'));
    init(hotRef.value, hotOption(data.value.hotWords));
    init(langRef.value, langOption(data.value.languageDistribution));
  } finally {
    loading.value = false;
  }
}

const onResize = () => charts.forEach((c) => c.resize());

onMounted(() => {
  load();
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  charts.forEach((c) => c.dispose());
});
</script>

<style scoped>
.stat-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
.stat-card { padding: 18px 20px; }
.stat-card.highlight { background: linear-gradient(140deg, #fffbeb, #fff); }
.stat-label { font-size: 12.5px; color: var(--ink-3); }
.stat-value { font-size: 26px; font-weight: 700; margin-top: 8px; }
.stat-hint { font-size: 12px; color: var(--ink-3); margin-top: 6px; }
.chart-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 8px; }
.chart-head h3 { font-size: 15px; }
.chart-lg { height: 320px; }
.chart-md { height: 280px; }
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
@media (max-width: 1200px) {
  .stat-grid { grid-template-columns: repeat(2, 1fr); }
  .grid-2 { grid-template-columns: 1fr; }
}
</style>
