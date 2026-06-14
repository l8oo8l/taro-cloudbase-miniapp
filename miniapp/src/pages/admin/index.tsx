import Taro from '@tarojs/taro'
import { Button, View } from '@tarojs/components'
import { ensureLogin, useUserStore } from '@/store/user'
import { useEffect } from 'react'
import './index.scss'

export default function AdminPage() {
  const user = useUserStore((s) => s.user)

  useEffect(() => {
    ensureLogin()
  }, [])

  return (
    <View className='page admin-page'>
      <View className='section'>
        <View className='title'>管理台</View>
        <View className='muted'>这里放运营配置、用户管理、数据看板等后台能力。</View>
        <View className='muted'>当前用户：{user?.nickname || '-'}</View>
      </View>
      <Button className='ghost-btn' onClick={() => Taro.switchTab({ url: '/pages/mine/index' })}>
        返回我的
      </Button>
    </View>
  )
}
