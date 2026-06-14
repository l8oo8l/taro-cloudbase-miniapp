import Taro from '@tarojs/taro'
import { Button, View } from '@tarojs/components'
import { useUserStore } from '@/store/user'
import './index.scss'

export default function LoginPage() {
  const loading = useUserStore((s) => s.loading)
  const loginWithCode = useUserStore((s) => s.loginWithCode)

  async function handleLogin() {
    const code = await new Promise<string>((resolve, reject) => {
      Taro.login({
        success: (res) => res.code ? resolve(res.code) : reject(new Error('no code')),
        fail: () => reject(new Error('wx.login failed'))
      })
    })
    await loginWithCode(code)
    Taro.reLaunch({ url: '/pages/home/index' })
  }

  return (
    <View className='page login-page'>
      <View className='section'>
        <View className='title'>登录</View>
        <View className='muted'>使用微信云开发 openid 创建或刷新用户。</View>
      </View>
      <Button className='primary-btn' loading={loading} onClick={handleLogin}>微信登录</Button>
    </View>
  )
}
