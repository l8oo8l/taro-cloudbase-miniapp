const cloud = require('wx-server-sdk')
const crypto = require('crypto')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const collections = {
  users: 'users',
  todos: 'todos',
  systemConfig: 'system_config'
}

const routes = []

exports.main = async (event = {}, context = {}) => {
  const ctx = normalizeContext(event, context)
  try {
    const match = matchRoute(ctx.method, ctx.path)
    if (!match) return error(404, '接口不存在')
    ctx.params = match.params
    return await match.handler(ctx)
  } catch (e) {
    const code = Number(e && e.code) || 500
    const message = publicErrorMessage(e)
    console.error('[api]', ctx.method, ctx.path, e)
    return error(code, message)
  }
}

route('POST', '/api/auth/login', async (ctx) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID || ''
  if (!openid) throw appError(401, '无法获取 openid')

  const now = new Date().toISOString()
  const existing = await db.collection(collections.users).where({ openid }).limit(1).get()
  let user = existing.data && existing.data[0]
  if (!user) {
    const doc = {
      openid,
      nickname: `用户${openid.slice(-6) || '000000'}`,
      avatar: '',
      role: 'customer',
      createdAt: now,
      updatedAt: now
    }
    const created = await db.collection(collections.users).add({ data: doc })
    user = { ...doc, _id: created._id }
  }

  return ok({
    token: signToken(openid),
    user: stripPrivateUser(user)
  })
})

route('GET', '/api/me', async (ctx) => {
  const user = await requireUser(ctx)
  return ok(stripPrivateUser(user))
})

route('PUT', '/api/me', async (ctx) => {
  const user = await requireUser(ctx)
  const patch = {}
  if (typeof ctx.data.nickname === 'string') patch.nickname = ctx.data.nickname.trim().slice(0, 32)
  if (typeof ctx.data.avatar === 'string') patch.avatar = ctx.data.avatar.trim()
  patch.updatedAt = new Date().toISOString()
  await db.collection(collections.users).doc(user._id).update({ data: patch })
  return ok(stripPrivateUser({ ...user, ...patch }))
})

route('POST', '/api/me/promote', async (ctx) => {
  const user = await requireUser(ctx)
  const secret = String(ctx.data.secret || '')
  const role = String(ctx.data.role || '')
  const expected = String(process.env.PROMOTE_SECRET || 'starter-dev')
  if (!expected || secret !== expected) throw appError(403, '开发口令不正确')
  if (!['customer', 'rider', 'admin'].includes(role)) throw appError(400, '角色不合法')

  const patch = { role, updatedAt: new Date().toISOString() }
  await db.collection(collections.users).doc(user._id).update({ data: patch })
  return ok(stripPrivateUser({ ...user, ...patch }))
})

route('GET', '/api/todos', async (ctx) => {
  const user = await requireUser(ctx)
  const res = await db.collection(collections.todos)
    .where({ userId: user._id })
    .orderBy('createdAt', 'desc')
    .limit(100)
    .get()
  return ok((res.data || []).map(withId))
})

route('POST', '/api/todos', async (ctx) => {
  const user = await requireUser(ctx)
  const title = String(ctx.data.title || '').trim()
  if (!title) throw appError(400, '请输入标题')
  const now = new Date().toISOString()
  const doc = {
    title: title.slice(0, 80),
    done: false,
    userId: user._id,
    createdAt: now,
    updatedAt: now
  }
  const created = await db.collection(collections.todos).add({ data: doc })
  return ok({ ...doc, _id: created._id })
})

route('PUT', '/api/todos/:id', async (ctx) => {
  const user = await requireUser(ctx)
  const todo = await getOwnedTodo(ctx.params.id, user._id)
  const patch = {
    done: ctx.data.done === true,
    updatedAt: new Date().toISOString()
  }
  if (typeof ctx.data.title === 'string') patch.title = ctx.data.title.trim().slice(0, 80)
  await db.collection(collections.todos).doc(todo._id).update({ data: patch })
  return ok({ ...todo, ...patch })
})

route('DELETE', '/api/todos/:id', async (ctx) => {
  const user = await requireUser(ctx)
  const todo = await getOwnedTodo(ctx.params.id, user._id)
  await db.collection(collections.todos).doc(todo._id).remove()
  return ok(null)
})

function normalizeContext(event, context) {
  const method = String(event.method || 'GET').toUpperCase()
  const path = normalizePath(event.path || '/')
  return {
    event,
    context,
    method,
    path,
    data: event.data || {},
    token: event.token || '',
    params: {}
  }
}

function route(method, pattern, handler) {
  routes.push({
    method: String(method || 'GET').toUpperCase(),
    pattern,
    parts: normalizePath(pattern).split('/').filter(Boolean),
    handler
  })
}

function matchRoute(method, path) {
  const parts = normalizePath(path).split('/').filter(Boolean)
  for (const item of routes) {
    if (item.method !== method || item.parts.length !== parts.length) continue
    const params = {}
    let okRoute = true
    for (let i = 0; i < item.parts.length; i += 1) {
      const expected = item.parts[i]
      const actual = parts[i]
      if (expected.startsWith(':')) {
        params[expected.slice(1)] = decodeURIComponent(actual)
      } else if (expected !== actual) {
        okRoute = false
        break
      }
    }
    if (okRoute) return { handler: item.handler, params }
  }
  return null
}

async function requireUser(ctx) {
  const payload = verifyToken(ctx.token)
  if (!payload || !payload.openid) throw appError(401, '未登录')
  const res = await db.collection(collections.users).where({ openid: payload.openid }).limit(1).get()
  const user = res.data && res.data[0]
  if (!user) throw appError(401, '用户不存在')
  return user
}

async function requireRole(ctx, role) {
  const user = await requireUser(ctx)
  if (user.role !== role && user.role !== 'admin') throw appError(403, '无权限')
  return user
}

async function getOwnedTodo(id, userId) {
  if (!isValidId(id)) throw appError(400, 'ID 不合法')
  const res = await db.collection(collections.todos).doc(String(id)).get().catch(() => null)
  const todo = res && res.data
  if (!todo || todo.userId !== userId) throw appError(404, '数据不存在')
  return withId(todo)
}

function signToken(openid) {
  const issuedAt = Date.now()
  const body = `${openid}.${issuedAt}`
  const sign = hmac(body)
  return `${body}.${sign}`
}

function verifyToken(token) {
  const parts = String(token || '').split('.')
  if (parts.length !== 3) return null
  const [openid, issuedAt, sign] = parts
  if (!openid || !issuedAt || hmac(`${openid}.${issuedAt}`) !== sign) return null
  return { openid, issuedAt: Number(issuedAt) || 0 }
}

function hmac(text) {
  const secret = process.env.TOKEN_SECRET || 'starter-token-secret'
  return crypto.createHmac('sha256', secret).update(text).digest('hex')
}

function ok(data = null) {
  return { code: 0, message: 'ok', data }
}

function error(code, message, data = null) {
  return { code, message, data }
}

function appError(code, message) {
  const e = new Error(message)
  e.code = code
  return e
}

function publicErrorMessage(e) {
  if (!e) return '服务异常'
  if (Number(e.code) && Number(e.code) < 500) return e.message || '请求失败'
  return process.env.NODE_ENV === 'development' ? (e.message || '服务异常') : '服务异常'
}

function withId(row) {
  if (!row || typeof row !== 'object') return row
  return { ...row, _id: row._id || row.id }
}

function stripPrivateUser(user) {
  return withId({
    _id: user._id,
    nickname: user.nickname || '',
    avatar: user.avatar || '',
    role: user.role || 'customer',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  })
}

function normalizePath(path) {
  const raw = String(path || '/').split('?')[0]
  const normalized = raw.startsWith('/') ? raw : `/${raw}`
  return normalized.replace(/\/+/g, '/').replace(/\/$/, '') || '/'
}

function isValidId(id) {
  const s = String(id || '').trim()
  return !!s && s !== 'undefined' && s !== 'null'
}

module.exports._internal = {
  route,
  matchRoute,
  requireRole
}
