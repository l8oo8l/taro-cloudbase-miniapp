export type Role = 'customer' | 'rider' | 'admin'

export interface UserInfo {
  _id: string
  openid?: string
  nickname: string
  avatar?: string
  role: Role
  createdAt?: string
  updatedAt?: string
}

export interface Todo {
  _id: string
  title: string
  done: boolean
  userId: string
  createdAt: string
  updatedAt: string
}
