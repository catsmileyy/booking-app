import { createContext } from 'react'
import type { LoginRequest, User } from '../api/types'

export type AuthStatus = 'loading' | 'anonymous' | 'authenticated' | 'error'

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  accessToken: string | null
  error: string | null
  login: (credentials: LoginRequest) => Promise<void>
  logout: () => void
  updateUser: (user: User) => void
  retrySession: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
