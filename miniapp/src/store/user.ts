import { create } from 'zustand'
import Taro from '@tarojs/taro'
import type { Role, UserInfo } from '@/types/api'
import { fetchProfile, login as loginApi } from '@/services/api'
import { clearToken, setToken } from '@/services/request'

const ACTIVE_ROLE_KEY = 'starter_active_role'

export function availableRoles(realRole?: Role | string): Role[] {
  if (realRole === 'admin') return ['admin', 'rider', 'customer']
  if (realRole === 'rider') return ['rider', 'customer']
  return ['customer']
}

export function homePathOf(role: Role): string {
  if (role === 'admin') return '/pages/admin/index'
  if (role === 'rider') return '/pages/rider/index'
  return '/pages/home/index'
}

interface UserState {
  user: UserInfo | null
  activeRole: Role
  loading: boolean
  loginWithCode: (code: string) => Promise<UserInfo>
  refresh: () => Promise<UserInfo | null>
  setActiveRole: (role: Role) => void
  logout: () => void
}

export const useUserStore = create<UserState>((set, get) => ({
  user: null,
  activeRole: readPersistedRole() || 'customer',
  loading: false,
  async loginWithCode(code) {
    set({ loading: true })
    try {
      const res = await loginApi(code)
      setToken(res.token)
      const activeRole = pickActiveRole(res.user, get().activeRole)
      persistRole(activeRole)
      set({ user: res.user, activeRole })
      return res.user
    } finally {
      set({ loading: false })
    }
  },
  async refresh() {
    try {
      const user = await fetchProfile(true)
      const activeRole = pickActiveRole(user, get().activeRole)
      persistRole(activeRole)
      set({ user, activeRole })
      return user
    } catch {
      return null
    }
  },
  setActiveRole(role) {
    const allow = availableRoles(get().user?.role)
    const activeRole = allow.includes(role) ? role : allow[0]
    persistRole(activeRole)
    set({ activeRole })
    Taro.reLaunch({ url: homePathOf(activeRole) })
  },
  logout() {
    clearToken()
    persistRole(null)
    set({ user: null, activeRole: 'customer' })
    Taro.reLaunch({ url: '/pages/login/index' })
  }
}))

export async function ensureLogin(): Promise<UserInfo> {
  const { user, refresh, loginWithCode } = useUserStore.getState()
  if (user) return user
  const fresh = await refresh()
  if (fresh) return fresh
  const code = await new Promise<string>((resolve, reject) => {
    Taro.login({
      success: (res) => res.code ? resolve(res.code) : reject(new Error('no code')),
      fail: () => reject(new Error('wx.login failed'))
    })
  })
  return loginWithCode(code)
}

function pickActiveRole(user: UserInfo | null, current: Role): Role {
  const allow = availableRoles(user?.role)
  if (allow.includes(current)) return current
  return allow[0] || 'customer'
}

function readPersistedRole(): Role | null {
  try {
    const role = Taro.getStorageSync(ACTIVE_ROLE_KEY)
    if (role === 'customer' || role === 'rider' || role === 'admin') return role
  } catch {}
  return null
}

function persistRole(role: Role | null) {
  try {
    if (role) Taro.setStorageSync(ACTIVE_ROLE_KEY, role)
    else Taro.removeStorageSync(ACTIVE_ROLE_KEY)
  } catch {}
}
