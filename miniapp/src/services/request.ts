import Taro from '@tarojs/taro'

declare const API_BASE: string
declare const USE_CLOUDBASE: boolean
declare const CLOUDBASE_ENV: string

export interface ApiResp<T = any> {
  code: number
  message: string
  data: T
}

const TOKEN_KEY = 'starter_token'

export function setToken(token: string) {
  Taro.setStorageSync(TOKEN_KEY, token)
}

export function getToken(): string {
  return Taro.getStorageSync(TOKEN_KEY) || ''
}

export function clearToken() {
  Taro.removeStorageSync(TOKEN_KEY)
}

export interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: any
  silent?: boolean
}

let cloudbaseInitialized = false
let lastTransportToastAt = 0

export function ensureCloudbaseInit() {
  if (!USE_CLOUDBASE || cloudbaseInitialized) return
  const cloud = (Taro as any).cloud
  if (!cloud || !cloud.init) return
  cloud.init({
    env: CLOUDBASE_ENV || undefined,
    traceUser: true
  })
  cloudbaseInitialized = true
}

export async function request<T = any>(opts: RequestOptions): Promise<T> {
  if (USE_CLOUDBASE) {
    const body = await requestViaCloudbase<T>(opts)
    return unwrapBody(opts, body)
  }

  const token = getToken()
  const res = await Taro.request<ApiResp<T>>({
    url: API_BASE + opts.url,
    method: opts.method || 'GET',
    data: opts.data,
    timeout: 10000,
    header: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  }).catch((err) => {
    showTransportError(opts)
    throw err
  })
  return unwrapBody(opts, res.data)
}

function unwrapBody<T>(opts: RequestOptions, body: any): T {
  if (!body || typeof body.code !== 'number') {
    throw new Error('invalid response')
  }
  if (body.code === 401) {
    clearToken()
    if (!opts.silent) {
      setTimeout(() => Taro.reLaunch({ url: '/pages/login/index' }), 0)
    }
    throw new Error(body.message || '未登录')
  }
  if (body.code !== 0) {
    if (!opts.silent) {
      Taro.showToast({ title: body.message || '请求失败', icon: 'none' })
    }
    throw new Error(body.message || 'error')
  }
  return body.data
}

async function requestViaCloudbase<T = any>(opts: RequestOptions): Promise<ApiResp<T>> {
  ensureCloudbaseInit()
  const cloud = (Taro as any).cloud
  if (!cloud || !cloud.callFunction) {
    showTransportError(opts)
    throw new Error('cloudbase not initialized')
  }
  const token = getToken()
  const resp = await cloud.callFunction({
    name: 'api',
    data: {
      path: opts.url,
      method: opts.method || 'GET',
      data: opts.data || {},
      token
    }
  }).catch((err: any) => {
    showTransportError(opts)
    throw err
  })
  return (resp?.result || {}) as ApiResp<T>
}

function showTransportError(opts: RequestOptions) {
  if (opts.silent) return
  const now = Date.now()
  if (now - lastTransportToastAt < 2500) return
  lastTransportToastAt = now
  Taro.showToast({
    title: USE_CLOUDBASE ? '服务连接异常，请稍后重试' : '网络异常，请检查服务器',
    icon: 'none'
  })
}
