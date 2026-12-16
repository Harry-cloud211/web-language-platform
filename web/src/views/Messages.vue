<template>
  <div class="page">
    <div class="chat-layout card">
      <aside class="contacts">
        <div class="contacts-head">
          <h3>私信咨询</h3>
          <el-button size="small" type="primary" plain :icon="Plus" @click="openPicker">发起咨询</el-button>
        </div>

        <div v-if="auth.hasPerm(['message:consult'])" class="consult-setting">
          <div class="grow">
            <div class="small">接收学生私信咨询</div>
            <div class="muted small">{{ auth.user?.accept_consult ? '已开启，学生可主动联系你' : '已关闭，学生无法发起咨询' }}</div>
          </div>
          <el-switch :model-value="!!auth.user?.accept_consult" @change="toggleConsult" />
        </div>

        <el-scrollbar class="contact-scroll">
          <div
            v-for="c in conversations"
            :key="c.id"
            class="contact"
            :class="{ active: active?.id === c.id }"
            @click="selectContact(c)"
          >
            <el-avatar :size="36" :style="{ background: avatarColor(c.nickname) }">{{ initials(c.nickname) }}</el-avatar>
            <div class="grow">
              <div class="contact-top">
                <span class="contact-name">{{ c.nickname }}</span>
                <span class="muted small">{{ timeAgo(c.lastTime) }}</span>
              </div>
              <div class="contact-last ellipsis">{{ c.lastFromMe ? '我：' : '' }}{{ c.lastMessage || '开始新的对话' }}</div>
            </div>
            <el-badge v-if="c.unread" :value="c.unread" />
          </div>
          <div v-if="!conversations.length" class="empty">还没有会话，点击右上角发起咨询</div>
        </el-scrollbar>
      </aside>

      <section class="chat-main">
        <template v-if="active">
          <header class="chat-head">
            <div class="flex center gap-8">
              <el-avatar :size="34" :style="{ background: avatarColor(active.nickname) }">{{ initials(active.nickname) }}</el-avatar>
              <div>
                <div class="chat-name">{{ active.nickname }}</div>
                <div class="muted small">{{ active.role_name }}<template v-if="active.language"> · {{ active.language }}</template></div>
              </div>
            </div>
            <el-tag v-if="active.role_name === '教师' && !active.accept_consult" size="small" type="info">该教师已关闭私信</el-tag>
          </header>

          <el-scrollbar ref="scrollRef" class="message-scroll">
            <div v-if="active.consult_intro" class="intro">
              <strong>{{ active.nickname }}</strong>：{{ active.consult_intro }}
            </div>
            <div v-for="m in messages" :key="m.id" class="bubble-row" :class="{ mine: m.from_id === auth.user?.id }">
              <el-avatar v-if="m.from_id !== auth.user?.id" :size="30" :style="{ background: avatarColor(active.nickname) }">
                {{ initials(active.nickname) }}
              </el-avatar>
              <div class="bubble">
                {{ m.content }}
                <div class="bubble-time">{{ formatDateTime(m.created_at) }}</div>
              </div>
              <el-avatar v-if="m.from_id === auth.user?.id" :size="30" :style="{ background: avatarColor(auth.user?.nickname) }">
                {{ initials(auth.user?.nickname) }}
              </el-avatar>
            </div>
            <div v-if="!messages.length" class="empty">还没有消息，打个招呼吧</div>
          </el-scrollbar>

          <footer class="chat-input">
            <el-input
              v-model="draft"
              type="textarea"
              :rows="3"
              maxlength="1000"
              placeholder="输入消息，Enter 发送，Shift + Enter 换行"
              @keydown.enter.exact.prevent="send"
            />
            <div class="input-foot">
              <span class="muted small">请勿发送广告或与学习无关的内容</span>
              <el-button type="primary" :loading="sending" @click="send">发送</el-button>
            </div>
          </footer>
        </template>
        <div v-else class="chat-placeholder">
          <el-icon class="ph-icon"><ChatDotRound /></el-icon>
          <p>选择左侧会话开始交流</p>
          <p class="muted small">学生可向开启咨询的教师提问，教师可在班级内与学生沟通学习进度</p>
        </div>
      </section>
    </div>

    <el-dialog v-model="pickerVisible" title="选择咨询对象" width="560px">
      <p class="muted small">仅展示已开启私信咨询的教师</p>
      <div class="teacher-list">
        <div v-for="t in teachers" :key="t.id" class="teacher-item" @click="startChat(t)">
          <el-avatar :size="40" :style="{ background: avatarColor(t.nickname) }">{{ initials(t.nickname) }}</el-avatar>
          <div class="grow">
            <div class="teacher-name">{{ t.nickname }}</div>
            <div class="muted small">{{ t.language }} · {{ t.consult_intro || '暂无咨询说明' }}</div>
          </div>
          <el-tag size="small" :type="t.accept_consult ? 'success' : 'info'" effect="plain">
            {{ t.accept_consult ? '可咨询' : '已关闭' }}
          </el-tag>
        </div>
        <el-empty v-if="!teachers.length" description="暂无可咨询教师" />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ChatDotRound, Plus } from '@element-plus/icons-vue';
import { authApi, messageApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { avatarColor, formatDateTime, initials, timeAgo } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const conversations = ref([]);
const active = ref(null);
const messages = ref([]);
const draft = ref('');
const sending = ref(false);
const pickerVisible = ref(false);
const teachers = ref([]);
const scrollRef = ref();
let timer = null;

async function loadConversations() {
  conversations.value = await messageApi.conversations();
}

async function selectContact(contact) {
  const data = await messageApi.chat(contact.id);
  active.value = data.user;
  messages.value = data.list;
  contact.unread = 0;
  auth.refreshUnread();
  await nextTick();
  scrollToBottom();
}

function scrollToBottom() {
  const wrap = scrollRef.value?.wrapRef;
  if (wrap) wrap.scrollTop = wrap.scrollHeight;
}

async function send() {
  if (!draft.value.trim()) return;
  if (!active.value) return;
  sending.value = true;
  try {
    await messageApi.send({ toId: active.value.id, content: draft.value.trim() });
    const data = await messageApi.chat(active.value.id);
    messages.value = data.list;
    draft.value = '';
    await loadConversations();
    await nextTick();
    scrollToBottom();
  } finally {
    sending.value = false;
  }
}

async function openPicker() {
  teachers.value = await authApi.teachers();
  pickerVisible.value = true;
}

async function startChat(t) {
  if (!t.accept_consult && t.id !== auth.user.id) {
    ElMessage.warning('该教师暂未开启私信咨询');
    return;
  }
  pickerVisible.value = false;
  const data = await messageApi.chat(t.id);
  active.value = data.user;
  messages.value = data.list;
  router.replace({ path: '/messages', query: { to: t.id } });
  await loadConversations();
  await nextTick();
  scrollToBottom();
}

async function toggleConsult(value) {
  const res = await messageApi.setConsult({ acceptConsult: value, consultIntro: auth.user?.consult_intro });
  auth.user.accept_consult = res.acceptConsult;
  ElMessage.success(value ? '已开启私信咨询' : '已关闭私信咨询');
}

onMounted(async () => {
  await loadConversations();
  const to = Number(route.query.to);
  if (to) {
    const data = await messageApi.chat(to);
    active.value = data.user;
    messages.value = data.list;
    await nextTick();
    scrollToBottom();
  } else if (conversations.value.length) {
    selectContact(conversations.value[0]);
  }
  timer = setInterval(async () => {
    await loadConversations();
    if (active.value) {
      const data = await messageApi.chat(active.value.id);
      messages.value = data.list;
    }
  }, 15000);
});

onBeforeUnmount(() => timer && clearInterval(timer));
</script>

<style scoped>
.chat-layout { display: grid; grid-template-columns: 300px 1fr; height: calc(100vh - 128px); overflow: hidden; }
.contacts { border-right: 1px solid var(--line); display: flex; flex-direction: column; }
.contacts-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 18px 12px; }
.contacts-head h3 { font-size: 15px; }
.consult-setting { display: flex; align-items: center; gap: 10px; margin: 0 14px 10px; padding: 10px 12px; background: #fafbff; border-radius: 10px; }
.contact-scroll { flex: 1; }
.contact { display: flex; align-items: center; gap: 10px; padding: 12px 16px; cursor: pointer; }
.contact:hover { background: #fafbff; }
.contact.active { background: var(--brand-soft); }
.contact-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.contact-name { font-size: 13.5px; font-weight: 600; }
.contact-last { font-size: 12px; color: var(--ink-3); margin-top: 3px; }
.empty { text-align: center; color: var(--ink-3); font-size: 12.5px; padding: 24px 10px; }

.chat-main { display: flex; flex-direction: column; min-width: 0; }
.chat-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 22px; border-bottom: 1px solid var(--line); }
.chat-name { font-size: 14.5px; font-weight: 600; }
.message-scroll { flex: 1; padding: 18px 22px; background: #fbfcff; }
.intro { background: #f0f4ff; color: var(--ink-2); font-size: 12.5px; padding: 10px 14px; border-radius: 10px; margin-bottom: 16px; line-height: 1.7; }
.bubble-row { display: flex; gap: 8px; margin-bottom: 14px; align-items: flex-start; }
.bubble-row.mine { justify-content: flex-end; }
.bubble { max-width: 68%; padding: 10px 14px; border-radius: 12px; background: #fff; box-shadow: var(--shadow-sm); font-size: 13.5px; line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
.bubble-row.mine .bubble { background: var(--brand); color: #fff; }
.bubble-time { font-size: 11px; opacity: 0.6; margin-top: 5px; }
.chat-input { border-top: 1px solid var(--line); padding: 14px 22px 18px; }
.input-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; }
.chat-placeholder { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--ink-3); gap: 8px; }
.ph-icon { font-size: 40px; color: #c9cddd; }
.chat-placeholder p { margin: 0; font-size: 13px; }

.teacher-list { display: grid; gap: 10px; margin-top: 12px; max-height: 380px; overflow-y: auto; }
.teacher-item { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; cursor: pointer; }
.teacher-item:hover { border-color: var(--brand); background: #fafbff; }
.teacher-name { font-size: 14px; font-weight: 600; }

@media (max-width: 980px) {
  .chat-layout { grid-template-columns: 1fr; height: auto; }
  .contacts { max-height: 260px; }
  .message-scroll { min-height: 340px; }
}
</style>
