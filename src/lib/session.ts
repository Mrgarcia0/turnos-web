import type { Business } from './api/types'

const SESSION_KEY = 'turnos.session'

export interface StoredSession {
  token: string
  business: Business
}

export function getStoredSession(): StoredSession | null {
  const raw = localStorage.getItem(SESSION_KEY)

  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as StoredSession
  } catch {
    return null
  }
}

export function setStoredSession(session: StoredSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearStoredSession(): void {
  localStorage.removeItem(SESSION_KEY)
}

export function getToken(): string | null {
  return getStoredSession()?.token ?? null
}
