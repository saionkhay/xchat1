<template>
  <div class="header">
    <div class="header-title">微信</div>
    <div class="header-right">
      <span style="font-size: 20px; cursor: pointer;" @click="refresh">↻</span>
    </div>
  </div>
  
  <div class="content">
    <ul class="list">
      <li class="item" style="cursor: default;">
        <div class="avatar" style="background: linear-gradient(135deg, #07C160, #0BC868); color: #fff;">{{ meInitial }}</div>
        <div class="info">
          <div class="name-row">
            <div class="name" style="font-weight: 500;">{{ me?.username }} (我)</div>
          </div>
          <div class="last-msg">微信号: {{ me?.username }}</div>
        </div>
        <div class="settings-btn" @click="showSettings = !showSettings">⚙</div>
      </li>
      
      <!-- 设置面板 -->
      <div v-if="showSettings" class="settings-panel">
        <div class="setting-item">
          <span>提示音</span>
          <div class="switch" :class="{active: notifications.state.settings.sound}" @click="notifications.toggleSound">
            <div class="switch-handle"></div>
          </div>
        </div>
        <div class="setting-item">
          <span>震动</span>
          <div class="switch" :class="{active: notifications.state.settings.vibration}" @click="notifications.toggleVibration">
            <div class="switch-handle"></div>
          </div>
        </div>
      </div>

      <div style="height: 10px; background: transparent;"></div>
      
      <li v-for="u in others" :key="u.id" class="item" @click="openChat(u.id)">
        <div class="avatar-container">
          <div class="avatar">{{ initial(u.username) }}</div>
          <div v-if="getUnread(u.id) > 0" class="badge-dot">{{ getUnread(u.id) }}</div>
        </div>
        <div class="info">
          <div class="name-row">
            <div class="name">{{ u.username }}</div>
            <div class="time">{{ getLastTime(u.id) }}</div>
          </div>
          <div class="last-msg">{{ getLastMsg(u.id) }}</div>
        </div>
      </li>
    </ul>
  </div>
  
  <div class="nav" style="border-top: 1px solid #e5e5e5; background: #f7f7f7; display: flex; height: 56px;">
    <div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #07C160; position: relative;">
      <span style="font-size: 20px; margin-bottom: 2px;">●</span>
      <span style="font-size: 10px;">微信</span>
      <div v-if="totalUnread > 0" class="badge-tab">{{ totalUnread > 99 ? '99+' : totalUnread }}</div>
    </div>
    <div @click="logoutAction" style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #999; cursor: pointer;">
      <span style="font-size: 20px; margin-bottom: 2px;">○</span>
      <span style="font-size: 10px;">我</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue"
import api from "../services/api"
import { getUser, logout } from "../services/auth"
import { useRouter } from "vue-router"
import { useNotifications } from "../services/notification"

const router = useRouter()
const me = ref(getUser())
const users = ref([])
const showSettings = ref(false)
const notifications = useNotifications()
let timer = null

function initial(name) {
  return name ? name.slice(0, 1).toUpperCase() : "U"
}

const meInitial = computed(() => initial(me.value?.username))
const others = computed(() => users.value.filter(u => u.id !== me.value?.id))
const totalUnread = computed(() => notifications.state.totalUnread)

function getUnread(uid) {
  return notifications.state.unreadMap[uid] || 0
}

function getLastMsg(uid) {
  const msg = notifications.state.lastMsgMap[uid]
  return msg ? msg.content : "点击开始聊天"
}

function getLastTime(uid) {
  const msg = notifications.state.lastMsgMap[uid]
  if (!msg) return ""
  const d = new Date(msg.createdAt)
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

async function refresh() {
  try {
    const [usersRes, notifyRes] = await Promise.all([
      api.get("/users"),
      api.get("/notifications/unread")
    ])
    users.value = usersRes.data
    notifications.update(notifyRes.data.unread, notifyRes.data.lastMsgs)
  } catch (e) {}
}

function openChat(id) {
  router.push(`/chat/${id}`)
}

function logoutAction() {
  if(confirm('确定要退出登录吗？')) {
    logout()
    router.replace("/login")
  }
}

onMounted(() => {
  refresh()
  timer = setInterval(refresh, 2000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>
