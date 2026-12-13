import * as React from 'react'
import { authApi, clearToken, getToken, setToken } from '../services/api'
import type { AuthUser } from '../types'
import { AuthContext } from './AuthContext'

const AUTH_KEY = 'insthink.auth'

interface StoredSession {
  user: AuthUser
  token: string
}

const isAuthUser = (value: unknown): value is AuthUser => {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<AuthUser>
  return (
    typeof candidate.name === 'string' &&
    typeof candidate.email === 'string' &&
    (candidate.role === 'user' || candidate.role === 'admin')
  )
}

const readSession = (): StoredSession | null => {
  try {
    const raw = window.localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredSession>
    const token = getToken()
    if (!token || !isAuthUser(parsed.user)) return null
    return { user: parsed.user, token }
  } catch {
    return null
  }
}

const writeSession = (session: StoredSession | null): void => {
  try {
    if (session) window.localStorage.setItem(AUTH_KEY, JSON.stringify({ user: session.user }))
    else window.localStorage.removeItem(AUTH_KEY)
  } catch {
    // Ignore storage failures; the session still lives in memory.
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = React.useState<StoredSession | null>(() => readSession())
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    let active = true
    const stored = readSession()

    if (!stored) {
      setReady(true)
      return () => {
        active = false
      }
    }

    setToken(stored.token)
    authApi
      .me()
      .then((user) => {
        if (!active) return
        setSession({ user, token: stored.token })
      })
      .catch(() => {
        if (!active) return
        clearToken()
        setSession(null)
      })
      .finally(() => {
        if (active) setReady(true)
      })

    return () => {
      active = false
    }
  }, [])

  React.useEffect(() => {
    if (session) {
      setToken(session.token)
      writeSession(session)
    } else {
      clearToken()
      writeSession(null)
    }
  }, [session])

  React.useEffect(() => {
    const handleUnauthorized = () => {
      clearToken()
      writeSession(null)
      setSession(null)
    }
    const handleStorage = () => {
      // Another tab removed the token (logout); mirror that state here.
      if (!getToken()) handleUnauthorized()
    }

    window.addEventListener('insthink:unauthorized', handleUnauthorized)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener('insthink:unauthorized', handleUnauthorized)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const login = React.useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const result = await authApi.login(email.trim(), password)
    setToken(result.token)
    setSession({ user: result.user, token: result.token })
    return result.user
  }, [])

  const register = React.useCallback(
    async (name: string, email: string, password: string, phone?: string): Promise<AuthUser> => {
      const result = await authApi.register({ name: name.trim(), email: email.trim(), password, phone })
      setToken(result.token)
      setSession({ user: result.user, token: result.token })
      return result.user
    },
    [],
  )

  const logout = React.useCallback(() => {
    setSession(null)
    clearToken()
  }, [])

  const value = {
    user: session?.user ?? null,
    isAdmin: session?.user.role === 'admin',
    ready,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
