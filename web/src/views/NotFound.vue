<template>
  <div class="notfound">
    <h1>404</h1>
    <p>页面走丢了，可能是链接有误或内容已被删除。</p>
    <el-button type="primary" @click="$router.push('/')">返回首页</el-button>
  </div>
</template>

<style scoped>
.notfound { height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; background: #fafbff; }
.notfound h1 { font-size: 84px; color: var(--brand); letter-spacing: 4px; }
.notfound p { color: var(--ink-3); }
</style>
