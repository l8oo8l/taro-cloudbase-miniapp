import Taro from '@tarojs/taro'
import { Button, View } from '@tarojs/components'
import { ensureLogin, useUserStore } from '@/store/user'
import { useEffect } from 'react'
import './index.scss'

export default function RiderPage() {
  const user = useUserStore((s) => s.user)

  useEffect(() => {
    ensureLogin()
  }, [])

  return (
    <View className='page rider-page'>
      <View className='section'>
        <View className='title'>工作台</View>
        <View className='muted'>这里放员工端、执行端或服务端工作流。</View>
        <View className='muted'>当前用户：{user?.nickname || '-'}</View>
      </View>
      <Button className='ghost-btn' onClick={() => Taro.switchTab({ url: '/pages/mine/index' })}>
        返回我的
      </Button>
    </View>
  )
}
