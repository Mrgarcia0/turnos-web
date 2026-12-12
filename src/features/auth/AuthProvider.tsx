import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { api, setUnauthorizedHandler } from '../../lib/api/client'
import { SESSION_EXPIRED_MESSAGE, toApiRequestError } from '../../lib/api/errors'
import {
  clearStoredSession,
  getStoredSession,
  setStoredSession,
  type StoredSession,
} from '../../lib/session'
import { AuthContext, type AuthContextValue } from './AuthContext'
import { getTokenExpiry } from './jwt'

// setTimeout stores its delay in a signed 32-bit integer, so longer waits are rescheduled.
const MAX_TIMEOUT_MS = 2_147_483_647

function readValidSession(): StoredSession | null {
  const stored = getStoredSession()

  if (!stored) {
    return null
  }

  const expiresAt = getTokenExpiry(stored.token)

  return expiresAt !== null && expiresAt > Date.now() ? stored : null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()

  const [session, setSession] = useState<StoredSession | null>(readValidSession)

  useEffect(() => {
    if (!session) {
      clearStoredSession()
    }
  }, [session])

  // Close the session by itself the moment the token expires.
  useEffect(() => {
    if (!session) {
      return
    }

    const expiresAt = getTokenExpiry(session.token)

    // A stored session always carries a decodable token (see readValidSession),
    // so there is nothing to schedule when the token cannot be read.
    if (expiresAt === null) {
      return
    }

    let timeout: ReturnType<typeof setTimeout>

    const scheduleExpiry = () => {
      const remaining = expiresAt - Date.now()

      if (remaining <= 0) {
        setSession(null)
        return
      }

      timeout = setTimeout(scheduleExpiry, Math.min(remaining, MAX_TIMEOUT_MS))
    }

    scheduleExpiry()

    return () => clearTimeout(timeout)
  }, [session])

  // An authenticated request answered 401 means the token is gone for good.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null)
      navigate('/login', {
        replace: true,
        state: { message: SESSION_EXPIRED_MESSAGE },
      })
    })

    return () => setUnauthorizedHandler(null)
  }, [navigate])

  const login = useCallback(async (email: string, password: string) => {
    const { data, error } = await api.POST('/auth/login', {
      body: { email, password },
    })

    if (error) {
      throw toApiRequestError(error)
    }

    const nextSession: StoredSession = {
      token: data.token,
      business: data.business,
    }

    setStoredSession(nextSession)
    setSession(nextSession)
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const { error } = await api.POST('/auth/register', {
        body: { name, email, password },
      })

      if (error) {
        throw toApiRequestError(error)
      }

      // The API registers without issuing a token, so log in right away.
      await login(email, password)
    },
    [login],
  )

  const logout = useCallback(() => {
    setSession(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      business: session?.business ?? null,
      isAuthenticated: session !== null,
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
