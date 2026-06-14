import { useEffect, useState } from 'react'
import Taro from '@tarojs/taro'
import { Button, Input, Text, View } from '@tarojs/components'
import { createTodo, deleteTodo, fetchTodos, toggleTodo } from '@/services/api'
import { ensureLogin, useUserStore } from '@/store/user'
import type { Todo } from '@/types/api'
import './index.scss'

export default function HomePage() {
  const user = useUserStore((s) => s.user)
  const [todos, setTodos] = useState<Todo[]>([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    bootstrap()
  }, [])

  async function bootstrap() {
    setLoading(true)
    try {
      await ensureLogin()
      setTodos(await fetchTodos())
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate() {
    const value = title.trim()
    if (!value) return
    const todo = await createTodo(value)
    setTodos((prev) => [todo, ...prev])
    setTitle('')
  }

  async function handleToggle(todo: Todo) {
    const next = await toggleTodo(todo._id, !todo.done)
    setTodos((prev) => prev.map((item) => item._id === next._id ? next : item))
  }

  async function handleDelete(todo: Todo) {
    await deleteTodo(todo._id)
    setTodos((prev) => prev.filter((item) => item._id !== todo._id))
  }

  return (
    <View className='page home-page'>
      <View className='section'>
        <View className='title'>快速开发模板</View>
        <View className='muted'>
          当前用户：{user ? `${user.nickname} / ${user.role}` : '登录中'}
        </View>
      </View>

      <View className='section composer'>
        <Input
          className='todo-input'
          value={title}
          placeholder='输入一条待办，用来验证 API 链路'
          onInput={(e) => setTitle(String(e.detail.value || ''))}
        />
        <Button className='primary-btn add-btn' onClick={handleCreate}>新增</Button>
      </View>

      <View className='section'>
        <View className='list-title'>示例资源</View>
        {loading && <View className='muted'>加载中...</View>}
        {!loading && todos.length === 0 && <View className='muted'>暂无数据</View>}
        {todos.map((todo) => (
          <View className='todo-row' key={todo._id}>
            <View className='todo-main' onClick={() => handleToggle(todo)}>
              <Text className={todo.done ? 'todo-title done' : 'todo-title'}>{todo.title}</Text>
              <Text className='todo-meta'>{todo.done ? '已完成' : '待处理'}</Text>
            </View>
            <Button className='delete-btn' onClick={() => handleDelete(todo)}>删除</Button>
          </View>
        ))}
      </View>

      <Button className='ghost-btn' onClick={() => Taro.switchTab({ url: '/pages/mine/index' })}>
        去我的
      </Button>
    </View>
  )
}
