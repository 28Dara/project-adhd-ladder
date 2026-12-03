import { createContext } from 'react'
import type { ApiOptions } from '../utils/authApi'

export type AuthenticatedRequest = (
  path: string,
  signal: AbortSignal,
  options?: ApiOptions,
) => Promise<unknown>

export interface UserProfile {
  id: string
  email: string
  displayName: string
  createdAt: string
  timeZone: string
}

export interface Session {
  user: UserProfile
}

export interface AuthCredentials {
  email: string
  password: string
}

export interface SignUpCredentials extends AuthCredentials {
  displayName: string
}

export interface AuthResult {
  session: Session | null
  error: string | null
}

export interface SignUpResult extends AuthResult {
  accountCreated: boolean
}

interface AuthContextValue {
  session: Session | null
  user: UserProfile | null
  isLoading: boolean
  sessionError: string | null
  retrySession: () => void
  signUp: (
    credentials: SignUpCredentials,
    signal: AbortSignal,
  ) => Promise<SignUpResult>
  signInWithPassword: (
    credentials: AuthCredentials,
    signal: AbortSignal,
  ) => Promise<AuthResult>
  signOut: () => Promise<string | null>
  updateDisplayName: (name: string) => Promise<string | null>
  requestAuthenticated: AuthenticatedRequest
}

export const CurrentUserContext = createContext<AuthContextValue | null>(null)
