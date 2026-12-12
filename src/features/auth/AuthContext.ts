import { createContext } from 'react'
import type { Business } from '../../lib/api/types'

export interface AuthContextValue {
  business: Business | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
