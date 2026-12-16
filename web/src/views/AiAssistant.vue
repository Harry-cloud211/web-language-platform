<template>
  <div class="page">
    <div class="ai-layout">
      <aside class="card history">
        <div class="history-head">
          <h3>对话记录</h3>
          <el-button size="small" type="primary" :icon="Plus" @click="newChat">新对话</el-button>
        </div>
        <el-scrollbar class="history-scroll">
          <div
            v-for="c in conversations"
            :key="c.id"
            class="history-item"
            :class="{ active: conversationId === c.id }"
            @click="openConversation(c.id)"
          >
            <el-icon><ChatLineSquare /></el-icon>
            <span class="grow ellipsis">{{ c.title }}</span>
            <el-icon class="del" @click.stop="removeConversation(c)"><Delete /></el-icon>
          </div>
          <div v-if="!conversations.length" class="muted small" style="padding: 16px">暂无对话记录</div>
        </el-scrollbar>
        <div class="history-foot">
          <div class="muted small">当前引擎：{{ engineLabel }}</div>
          <div class="muted small">语法 · 词汇 · 写作 · 学习规划</div>
        </div>
      </aside>

      <section class="card chat">
        <header class="chat-head">
          <div class="flex center gap-8">
            <div class="ai-logo"><el-icon><MagicStick /></el-icon></div>
            <div>
              <div class="chat-title">外语学习 AI 助手</div>
              <div class="muted small">{{ auth.user?.language }}方向 · 可追问、可分点讲解</div>
            </div>
          </div>
          <el-tag size="small" effect="plain" type="info">{{ engineLabel }}</el-tag>
        </header>

        <el-scrollbar ref="scrollRef" class="messages">
          <div v-if="!messages.length" class="welcome">
            <h2>你好{{ auth.user?.nickname ? `，${auth.user.nickname}` : '' }} 👋</h2>
            <p class="muted">我可以帮你讲解语法、分析句子、说明单词用法、给出写作模板与学习计划。</p>
            <div class="suggests">
              <div v-for="s in suggestions" :key="s" class="suggest" @click="ask(s)">{{ s }}</div>
            </div>
          </div>

          <div v-for="m in messages" :key="m.id" class="msg" :class="m.role">
            <div v-if="m.role === 'assistant'" class="avatar ai"><el-icon><MagicStick /></el-icon></div>
            <div class="bubble">
              <div class="answer">{{ m.content }}</div>
              <div class="msg-time">{{ formatDateTime(m.created_at) }}</div>
            </div>
            <div v-if="m.role === 'user'" class="avatar me">{{ initials(auth.user?.nickname) }}</div>
          </div>

          <div v-if="thinking" class="msg assistant">
            <div class="avatar ai"><el-icon><MagicStick /></el-icon></div>
            <div class="bubble thinking"><span></span><span></span><span></span></div>
          </div>
        </el-scrollbar>

        <footer class="input-area">
          <el-input
            v-model="draft"
            type="textarea"
            :rows="3"
            resize="none"
            maxlength="1000"
            placeholder="例如：定语从句里 which 和 that 怎么选？（Enter 发送，Shift + Enter 换行）"
            @keydown.enter.exact.prevent="send"
          />
          <div class="input-actions">
            <span class="muted small">答案由平台知识引擎生成，可作为学习参考，正式考试请以教材与教师讲解为准</span>
            <el-button type="primary" :loading="thinking" :disabled="!draft.trim()" @click="send">发送</el-button>
          </div>
        </footer>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { ChatLineSquare, Delete, MagicStick, Plus } from '@element-plus/icons-vue';
import { aiApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { formatDateTime, initials } from '@/utils/format';

const auth = useAuthStore();
const conversations = ref([]);
const conversationId = ref(null);
const messages = ref([]);
const suggestions = ref([]);
const draft = ref('');
const thinking = ref(false);
const engineLabel = ref('内置知识引擎');
const scrollRef = ref();

async function loadConversations() {
  conversations.value = await aiApi.conversations();
}

async function openConversation(id) {
  const data = await aiApi.messages(id);
  conversationId.value = id;
  messages.value = data.messages;
  await nextTick();
  scrollBottom();
}

function newChat() {
  conversationId.value = null;
  messages.value = [];
}

async function ask(text) {
  draft.value = text;
  await send();
}

async function send() {
  const content = draft.value.trim();
  if (!content || thinking.value) return;
  thinking.value = true;
  const temp = { id: `t-${Date.now()}`, role: 'user', content, created_at: new Date().toISOString().replace('T', ' ').slice(0, 19) };
  messages.value.push(temp);
  draft.value = '';
  await nextTick();
  scrollBottom();
  try {
    const res = await aiApi.chat({ conversationId: conversationId.value || undefined, content });
    conversationId.value = res.conversationId;
    engineLabel.value = res.source === 'llm' ? '大模型增强' : '内置知识引擎';
    const data = await aiApi.messages(res.conversationId);
    messages.value = data.messages;
    await loadConversations();
    await nextTick();
    scrollBottom();
  } catch {
    messages.value = messages.value.filter((m) => m.id !== temp.id);
    ElMessage.error('助手暂时无法回答，请稍后重试');
  } finally {
    thinking.value = false;
  }
}

async function removeConversation(c) {
  await ElMessageBox.confirm(`删除对话「${c.title}」？`, '删除对话', { type: 'warning' });
  await aiApi.remove(c.id);
  if (conversationId.value === c.id) newChat();
  await loadConversations();
}

function scrollBottom() {
  const wrap = scrollRef.value?.wrapRef;
  if (wrap) wrap.scrollTop = wrap.scrollHeight;
}

onMounted(async () => {
  suggestions.value = await aiApi.suggestions();
  await loadConversations();
});
</script>

<style scoped>
.ai-layout { display: grid; grid-template-columns: 260px 1fr; gap: 16px; height: calc(100vh - 128px); }
.history { display: flex; flex-direction: column; overflow: hidden; }
.history-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 16px 10px; }
.history-head h3 { font-size: 15px; }
.history-scroll { flex: 1; }
.history-item { display: flex; align-items: center; gap: 8px; padding: 10px 14px; font-size: 13px; cursor: pointer; color: var(--ink-2); }
.history-item:hover { background: #fafbff; }
.history-item.active { background: var(--brand-soft); color: var(--brand); }
.history-item .del { opacity: 0; font-size: 13px; }
.history-item:hover .del { opacity: 0.7; }
.history-item .del:hover { color: #f56c6c; }
.history-foot { border-top: 1px solid var(--line); padding: 12px 16px; display: grid; gap: 4px; }

.chat { display: flex; flex-direction: column; overflow: hidden; }
.chat-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 22px; border-bottom: 1px solid var(--line); }
.ai-logo { width: 36px; height: 36px; border-radius: 12px; display: grid; place-items: center; color: #fff; font-size: 18px; background: linear-gradient(135deg, #6366f1, #0d9488); }
.chat-title { font-size: 15px; font-weight: 600; }

.messages { flex: 1; padding: 22px 26px; background: #fbfcff; }
.welcome { max-width: 720px; margin: 24px auto; text-align: center; }
.welcome h2 { font-size: 22px; }
.welcome p { margin: 10px 0 22px; font-size: 13.5px; }
.suggests { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; text-align: left; }
.suggest { padding: 12px 14px; background: #fff; border: 1px solid var(--line); border-radius: 12px; font-size: 13px; cursor: pointer; transition: all 0.15s; }
.suggest:hover { border-color: var(--brand); color: var(--brand); transform: translateY(-1px); }

.msg { display: flex; gap: 10px; margin-bottom: 18px; align-items: flex-start; }
.msg.user { justify-content: flex-end; }
.avatar { width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; flex-shrink: 0; font-size: 13px; }
.avatar.ai { background: linear-gradient(135deg, #6366f1, #0d9488); color: #fff; }
.avatar.me { background: #eef2ff; color: var(--brand); font-weight: 600; }
.bubble { max-width: 76%; padding: 12px 16px; border-radius: 14px; background: #fff; box-shadow: var(--shadow-sm); font-size: 13.5px; line-height: 1.8; }
.msg.user .bubble { background: var(--brand); color: #fff; }
.answer { white-space: pre-wrap; word-break: break-word; }
.msg-time { font-size: 11px; opacity: 0.55; margin-top: 6px; }
.thinking { display: flex; gap: 5px; align-items: center; }
.thinking span { width: 6px; height: 6px; border-radius: 50%; background: var(--brand); animation: blink 1.2s infinite; }
.thinking span:nth-child(2) { animation-delay: 0.2s; }
.thinking span:nth-child(3) { animation-delay: 0.4s; }
@keyframes blink { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }

.input-area { border-top: 1px solid var(--line); padding: 14px 22px 18px; }
.input-actions { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; gap: 12px; }

@media (max-width: 1000px) {
  .ai-layout { grid-template-columns: 1fr; height: auto; }
  .history { max-height: 220px; }
  .messages { min-height: 420px; }
  .suggests { grid-template-columns: 1fr; }
}
</style>
