import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, ApiError, subscribeToUnauthorized } from '../api/client'
import type { LoginRequest, User } from '../api/types'
import { AuthContext } from './auth-context'
import type { AuthStatus } from './auth-context'

const SESSION_KEY = 'room-booking-session'

interface StoredSession {
  accessToken: string
  expiresAt: number
}

function readStoredSession(): StoredSession | null {
  const stored = sessionStorage.getItem(SESSION_KEY)
  if (!stored) return null

  try {
    const parsed: unknown = JSON.parse(stored)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'accessToken' in parsed &&
      typeof parsed.accessToken === 'string' &&
      'expiresAt' in parsed &&
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > Date.now()
    ) {
      return { accessToken: parsed.accessToken, expiresAt: parsed.expiresAt }
    }
  } catch {
    sessionStorage.removeItem(SESSION_KEY)
    return null
  }

  sessionStorage.removeItem(SESSION_KEY)
  return null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [storedSession, setStoredSession] = useState<StoredSession | null>(
    readStoredSession,
  )
  const [status, setStatus] = useState<AuthStatus>(
    storedSession ? 'loading' : 'anonymous',
  )
  const [user, setUser] = useState<User | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [restoreAttempt, setRestoreAttempt] = useState(0)

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY)
    setStoredSession(null)
    setUser(null)
    setError(null)
    setStatus('anonymous')
  }, [])

  const updateUser = useCallback((updatedUser: User) => {
    setUser(updatedUser)
  }, [])

  useEffect(() => subscribeToUnauthorized(logout), [logout])

  useEffect(() => {
    if (!storedSession || status !== 'loading') return

    let active = true

    api
      .getCurrentUser(storedSession.accessToken)
      .then((currentUser) => {
        if (!active) return
        setUser(currentUser)
        setStatus('authenticated')
      })
      .catch((cause: unknown) => {
        if (!active) return
        if (cause instanceof ApiError && cause.status === 401) {
          logout()
          return
        }
        setError(
          cause instanceof Error ? cause.message : 'Unable to restore session.',
        )
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [storedSession, restoreAttempt, status, logout])

  const login = useCallback(async (credentials: LoginRequest) => {
    const tokenResponse = await api.login(credentials)
    const session = {
      accessToken: tokenResponse.accessToken,
      expiresAt: Date.now() + tokenResponse.expiresIn * 1000,
    }
    const currentUser = await api.getCurrentUser(session.accessToken)

    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
    setStoredSession(session)
    setUser(currentUser)
    setError(null)
    setStatus('authenticated')
  }, [])

  const retrySession = useCallback(() => {
    setError(null)
    setStatus('loading')
    setRestoreAttempt((attempt) => attempt + 1)
  }, [])

  const value = useMemo(
    () => ({
      status,
      user,
      accessToken: storedSession?.accessToken ?? null,
      error,
      login,
      logout,
      updateUser,
      retrySession,
    }),
    [status, user, storedSession, error, login, logout, updateUser, retrySession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
