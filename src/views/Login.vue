<template>
  <div class="auth-page">
    <div class="auth-title">登录</div>
    <div class="form-group">
      <input v-model="username" class="form-input" placeholder="账号" />
    </div>
    <div class="form-group">
      <input v-model="password" type="password" class="form-input" placeholder="密码" @keyup.enter="login" />
    </div>
    <button class="primary-btn" @click="login">登录</button>
    <router-link to="/register" class="link-btn">没有账号？去注册</router-link>
  </div>
</template>

<script setup>
import { ref } from "vue"
import api from "../services/api"
import { setToken, setUser } from "../services/auth"
import { useRouter } from "vue-router"

const router = useRouter()
const username = ref("")
const password = ref("")

async function login() {
  if (!username.value || !password.value) return alert("请输入账号和密码")
  try {
    const { data } = await api.post("/auth/login", { username: username.value, password: password.value })
    setToken(data.token)
    setUser(data.user)
    router.replace("/users")
  } catch (e) {
    alert(e.response?.data?.message || "登录失败")
  }
}
</script>
