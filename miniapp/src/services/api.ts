import { request } from './request'
import type { Role, Todo, UserInfo } from '@/types/api'

export const login = (code: string) =>
  request<{ token: string; user: UserInfo }>({
    url: '/api/auth/login',
    method: 'POST',
    data: { code }
  })

export const fetchProfile = (silent = false) =>
  request<UserInfo>({ url: '/api/me', method: 'GET', silent })

export const updateProfile = (data: { nickname?: string; avatar?: string }) =>
  request<UserInfo>({ url: '/api/me', method: 'PUT', data })

export const promoteSelf = (secret: string, role: Role) =>
  request<UserInfo>({ url: '/api/me/promote', method: 'POST', data: { secret, role } })

export const fetchTodos = () =>
  request<Todo[]>({ url: '/api/todos', method: 'GET' })

export const createTodo = (title: string) =>
  request<Todo>({ url: '/api/todos', method: 'POST', data: { title } })

export const toggleTodo = (id: string, done: boolean) =>
  request<Todo>({ url: `/api/todos/${id}`, method: 'PUT', data: { done } })

export const deleteTodo = (id: string) =>
  request<void>({ url: `/api/todos/${id}`, method: 'DELETE' })
