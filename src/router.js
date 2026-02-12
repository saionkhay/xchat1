import { createRouter, createWebHistory } from "vue-router"
import Login from "./views/Login.vue"
import Register from "./views/Register.vue"
import Users from "./views/Users.vue"
import Chat from "./views/Chat.vue"
import { getToken } from "./services/auth"

const routes = [
  { path: "/", redirect: "/users" },
  { path: "/login", component: Login },
  { path: "/register", component: Register },
  { path: "/users", component: Users, meta: { requiresAuth: true } },
  { path: "/chat/:id", component: Chat, meta: { requiresAuth: true } }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  if (to.meta.requiresAuth && !getToken()) next("/login")
  else next()
})

export default router
