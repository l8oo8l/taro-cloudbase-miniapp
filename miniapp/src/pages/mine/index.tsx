import { useEffect, useState } from 'react'
import Taro from '@tarojs/taro'
import { Button, Input, View } from '@tarojs/components'
import { promoteSelf } from '@/services/api'
import { availableRoles, ensureLogin, homePathOf, useUserStore } from '@/store/user'
import type { Role } from '@/types/api'
import './index.scss'

export default function MinePage() {
  const { user, activeRole, setActiveRole, logout, refresh } = useUserStore()
  const [secret, setSecret] = useState('')

  useEffect(() => {
    ensureLogin()
  }, [])

  async function handlePromote(role: Role) {
    if (!secret.trim()) {
      Taro.showToast({ title: '请输入开发口令', icon: 'none' })
      return
    }
    await promoteSelf(secret.trim(), role)
    await refresh()
    Taro.showToast({ title: '角色已更新', icon: 'success' })
  }

  const roles = availableRoles(user?.role)

  return (
    <View className='page mine-page'>
      <View className='section'>
        <View className='title'>我的</View>
        <View className='muted'>昵称：{user?.nickname || '-'}</View>
        <View className='muted'>真实角色：{user?.role || '-'}</View>
        <View className='muted'>当前视角：{activeRole}</View>
      </View>

      <View className='section'>
        <View className='panel-title'>视角切换</View>
        <View className='role-grid'>
          {roles.map((role) => (
            <Button
              key={role}
              className={activeRole === role ? 'role-btn active' : 'role-btn'}
              onClick={() => setActiveRole(role)}
            >
              {role}
            </Button>
          ))}
        </View>
      </View>

      <View className='section'>
        <View className='panel-title'>开发提权</View>
        <Input
          className='secret-input'
          value={secret}
          password
          placeholder='PROMOTE_SECRET'
          onInput={(e) => setSecret(String(e.detail.value || ''))}
        />
        <View className='role-grid'>
          <Button className='role-btn' onClick={() => handlePromote('rider')}>设为 rider</Button>
          <Button className='role-btn' onClick={() => handlePromote('admin')}>设为 admin</Button>
        </View>
      </View>

      <Button className='ghost-btn mine-action' onClick={() => Taro.reLaunch({ url: homePathOf(activeRole) })}>
        当前视角首页
      </Button>
      <Button className='ghost-btn mine-action' onClick={logout}>退出登录</Button>
    </View>
  )
}
