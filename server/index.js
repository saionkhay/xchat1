import express from "express"
import cors from "cors"
import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"
import { Low } from "lowdb"
import { JSONFile } from "lowdb/node"
import { nanoid } from "nanoid"
import path from "node:path"
import fs from "node:fs"

const app = express()
app.use(cors())
app.use(express.json())

const DATA_DIR = path.resolve(process.cwd(), "data")
const DB_FILE = path.resolve(DATA_DIR, "db.json")
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({ users: [], messages: [] }, null, 2))
const adapter = new JSONFile(DB_FILE)
const db = new Low(adapter, { users: [], messages: [] })
await db.read()

const JWT_SECRET = "wechat-like-secret"

function auth(req, res, next) {
  const h = req.headers.authorization || ""
  const parts = h.split(" ")
  if (parts.length === 2 && parts[0] === "Bearer") {
    try {
      const payload = jwt.verify(parts[1], JWT_SECRET)
      req.user = payload
      return next()
    } catch (e) {
      return res.status(401).json({ error: "invalid_token" })
    }
  }
  res.status(401).json({ error: "no_token" })
}

app.post("/api/auth/register", async (req, res) => {
  const { username, password } = req.body || {}
  if (!username || !password) return res.status(400).json({ error: "missing_fields" })
  const exists = db.data.users.find(u => u.username.toLowerCase() === String(username).toLowerCase())
  if (exists) return res.status(409).json({ error: "username_taken" })
  const hash = bcrypt.hashSync(password, 10)
  const user = { id: nanoid(), username, password: hash, createdAt: Date.now() }
  db.data.users.push(user)
  await db.write()
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: "7d" })
  res.json({ token, user: { id: user.id, username: user.username } })
})

app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body || {}
  if (!username || !password) return res.status(400).json({ error: "missing_fields" })
  const user = db.data.users.find(u => u.username.toLowerCase() === String(username).toLowerCase())
  if (!user) return res.status(401).json({ error: "invalid_credentials" })
  const ok = bcrypt.compareSync(password, user.password)
  if (!ok) return res.status(401).json({ error: "invalid_credentials" })
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: "7d" })
  res.json({ token, user: { id: user.id, username: user.username } })
})

app.get("/api/users", auth, async (req, res) => {
  const list = db.data.users.map(u => ({ id: u.id, username: u.username }))
  res.json(list)
})

app.get("/api/chats/:otherId/messages", auth, async (req, res) => {
  const otherId = req.params.otherId
  const me = req.user.id
  const msgs = db.data.messages || []
  const list = msgs.filter(m => (m.from === me && m.to === otherId) || (m.from === otherId && m.to === me))
    .sort((a, b) => a.createdAt - b.createdAt)
  
  // 标记已读
  let changed = false
  list.forEach(m => {
    if (m.to === me && !m.read) {
      m.read = true
      changed = true
    }
  })
  if (changed) await db.write()
  
  res.json(list)
})

app.get("/api/notifications/unread", auth, async (req, res) => {
  const me = req.user.id
  const msgs = db.data.messages || []
  
  // 按发送者统计未读数
  const unreadMap = {}
  msgs.forEach(m => {
    if (m.to === me && !m.read) {
      unreadMap[m.from] = (unreadMap[m.from] || 0) + 1
    }
  })
  
  // 获取每个对话的最后一条消息
  const lastMsgMap = {}
  msgs.forEach(m => {
    if (m.from === me || m.to === me) {
      const otherId = m.from === me ? m.to : m.from
      if (!lastMsgMap[otherId] || m.createdAt > lastMsgMap[otherId].createdAt) {
        lastMsgMap[otherId] = m
      }
    }
  })
  
  res.json({ unread: unreadMap, lastMsgs: lastMsgMap })
})

app.post("/api/messages/send", auth, async (req, res) => {
  const { to, content } = req.body || {}
  if (!to || !content) return res.status(400).json({ error: "missing_fields" })
  const toUser = db.data.users.find(u => u.id === to)
  if (!toUser) return res.status(404).json({ error: "user_not_found" })
  const msg = { 
    id: nanoid(), 
    from: req.user.id, 
    to, 
    content, 
    read: false, 
    createdAt: Date.now() 
  }
  if (!db.data.messages) db.data.messages = []
  db.data.messages.push(msg)
  await db.write()
  res.json(msg)
})

const distDir = path.resolve(process.cwd(), "dist")
app.use(express.static(distDir))
app.get("*", (req, res, next) => {
  const indexFile = path.join(distDir, "index.html")
  if (fs.existsSync(indexFile)) res.sendFile(indexFile)
  else next()
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  process.stdout.write(`Backend running on http://localhost:${PORT}\n`)
})
