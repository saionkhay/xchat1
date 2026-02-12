<template>
  <div class="chat-container">
    <div class="header">
      <router-link to="/users" class="back-btn">微信</router-link>
      <div class="header-title">{{ otherName || '聊天' }}</div>
      <div class="header-right">
        <span style="font-size: 20px;">···</span>
      </div>
    </div>
    
    <div class="content chat-list" ref="listRef">
      <div v-for="m in messages" :key="m.id" class="msg-row" :class="m.from === me?.id ? 'me' : 'other'">
        <div class="avatar">{{ initial(m.from === me?.id ? me?.username : otherName) }}</div>
        <div class="bubble">
          {{ m.content }}
        </div>
      </div>
    </div>
    
    <div class="input-area">
      <div style="font-size: 24px; color: #7f8389; margin-right: 4px;">+</div>
      <input 
        class="input-box" 
        v-model="text" 
        placeholder="" 
        @keyup.enter="send" 
      />
      <div style="font-size: 24px; color: #7f8389; margin-left: 4px; margin-right: 8px;">☺</div>
      <button class="send-btn" @click="send" :disabled="sending || !text.trim()">
        {{ sending ? "..." : "发送" }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick, computed } from "vue"
import api from "../services/api"
import { getUser } from "../services/auth"
import { useRoute } from "vue-router"

const route = useRoute()
const otherId = ref(route.params.id)
const me = ref(getUser())
const messages = ref([])
const text = ref("")
const sending = ref(false)
const listRef = ref(null)
const otherUser = ref(null)
let timer = null

const otherName = computed(() => otherUser.value?.username || '用户')

function initial(name) {
  return name ? name.slice(0, 1).toUpperCase() : "U"
}

function scrollToBottom() {
  nextTick(() => {
    if (listRef.value) {
      listRef.value.scrollTop = listRef.value.scrollHeight
    }
  })
}

async function loadUser() {
  try {
    const { data } = await api.get("/users")
    otherUser.value = data.find(u => u.id == otherId.value)
  } catch(e) {}
}

async function load() {
  const { data } = await api.get(`/chats/${otherId.value}/messages`)
  const isAtBottom = listRef.value && (listRef.value.scrollHeight - listRef.value.scrollTop === listRef.value.clientHeight)
  messages.value = data
  if (isAtBottom || messages.value.length === data.length) {
    scrollToBottom()
  }
}

async function send() {
  if (!text.value.trim()) return
  sending.value = true
  try {
    await api.post("/messages/send", { to: otherId.value, content: text.value.trim() })
    text.value = ""
    await load()
    scrollToBottom()
  } catch (e) {
    alert("发送失败")
  } finally {
    sending.value = false
  }
}

onMounted(async () => {
  await loadUser()
  await load()
  scrollToBottom()
  timer = setInterval(load, 1500)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>
