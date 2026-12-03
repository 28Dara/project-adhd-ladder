import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import * as api from '../utils/authApi'
import {
  CurrentUserContext,
  type AuthenticatedRequest,
  type AuthCredentials,
  type AuthResult,
  type Session,
  type SignUpCredentials,
  type SignUpResult,
} from './authContextValue'

const tokenKey = 'adhd-ladder:access-token'
const unavailableMessage =
  'Authentication is unavailable. Please try again later.'
const interrupted = {
  session: null,
  error: 'The authentication request was interrupted.',
}

type VerifiedSession = Session & { token: string; expiresAt: number }
type SessionState = {
  session: VerifiedSession | null
  isLoading: boolean
  sessionError: string | null
}

const checking: SessionState = {
  session: null,
  isLoading: true,
  sessionError: null,
}
const signedOut: SessionState = { ...checking, isLoading: false }

function storedToken() {
  try {
    return window.localStorage.getItem(tokenKey)
  } catch {
    return null
  }
}

function tokenExpiry(token: string): number {
  const parts = token.split('.')
  if (parts.length !== 3 || parts.some((part) => !/^[\w-]+$/u.test(part)))
    return 0

  try {
    // The parsed expiry only schedules local logout. The API verifies the JWT.
    const { exp } = JSON.parse(
      atob(parts[1].replace(/-/gu, '+').replace(/_/gu, '/')),
    ) as {
      exp?: unknown
    }
    if (typeof exp === 'number' && Number.isSafeInteger(exp * 1000))
      return exp * 1000
  } catch {
    return 0
  }
  return 0
}

async function verifySession(
  token: string,
  signal: AbortSignal,
): Promise<VerifiedSession> {
  const expiresAt = tokenExpiry(token)
  if (expiresAt <= Date.now()) throw new api.AuthApiError(401)
  const user = await api.getProfile(token, signal)
  if (expiresAt <= Date.now()) throw new api.AuthApiError(401)
  return { user, token, expiresAt }
}

function isUnauthorized(error: unknown) {
  return error instanceof api.AuthApiError && error.status === 401
}

function authErrorMessage(error: unknown) {
  if (!(error instanceof api.AuthApiError)) return unavailableMessage
  if (error.publicMessage) return error.publicMessage
  switch (error.status) {
    case 400:
      return 'Check your email, password and other required fields.'
    case 401:
      return 'The email or password is incorrect.'
    case 409:
      return 'An account already exists for this email. Try logging in.'
    case 429:
      return 'Too many attempts. Wait a moment and try again.'
    default:
      return unavailableMessage
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(checking)
  const pending = useRef<AbortController | null>(null)
  const savingProfile = useRef<AbortSignal | null>(null)

  const beginRequest = useCallback(() => {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    return controller.signal
  }, [])

  const discardToken = useCallback((token: string) => {
    if (storedToken() !== token) return
    pending.current?.abort()
    try {
      window.localStorage.removeItem(tokenKey)
    } catch {
      // The current view must still sign out if browser storage becomes unavailable.
    }
    setState(signedOut)
  }, [])

  const verifiedToken = state.session?.token
  const requestAuthenticated = useCallback<AuthenticatedRequest>(
    async (path, signal, options) => {
      const token = storedToken()
      const sessionSignal = pending.current?.signal
      if (
        !token ||
        token !== verifiedToken ||
        !sessionSignal ||
        sessionSignal.aborted
      ) {
        throw new DOMException('The session has changed.', 'AbortError')
      }
      const scoped = AbortSignal.any([signal, sessionSignal])
      try {
        const result = await api.request(path, scoped, { ...options, token })
        scoped.throwIfAborted()
        if (storedToken() !== token)
          throw new DOMException('The session has changed.', 'AbortError')
        return result
      } catch (error) {
        if (!scoped.aborted && isUnauthorized(error)) discardToken(token)
        throw error
      }
    },
    [verifiedToken, discardToken],
  )

  const retrySession = useCallback(async () => {
    const signal = beginRequest()
    const token = storedToken()
    if (!token) {
      setState(signedOut)
      return
    }

    setState(checking)
    try {
      const session = await verifySession(token, signal)
      if (!signal.aborted && storedToken() === token)
        setState({ ...signedOut, session })
    } catch (error) {
      if (signal.aborted || storedToken() !== token) return
      if (isUnauthorized(error)) discardToken(token)
      else setState({ ...signedOut, sessionError: unavailableMessage })
    }
  }, [beginRequest, discardToken])

  useEffect(() => {
    // Let the effect subscribe before starting the initial session check.
    const initial = window.setTimeout(() => void retrySession(), 0)
    function syncSession(event: StorageEvent) {
      if (
        event.storageArea === window.localStorage &&
        (event.key === tokenKey || event.key === null)
      ) {
        void retrySession()
      }
    }
    window.addEventListener('storage', syncSession)
    return () => {
      window.clearTimeout(initial)
      window.removeEventListener('storage', syncSession)
      pending.current?.abort()
    }
  }, [retrySession])

  useEffect(() => {
    if (!state.session) return
    const { token, expiresAt } = state.session
    const timer = window.setTimeout(
      () => discardToken(token),
      Math.max(0, expiresAt - Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [state.session, discardToken])

  async function signUp(
    credentials: SignUpCredentials,
    viewSignal: AbortSignal,
  ): Promise<SignUpResult> {
    const previousToken = storedToken()
    const signal = AbortSignal.any([beginRequest(), viewSignal])
    try {
      await api.signUp(credentials, signal)
    } catch (error) {
      const result =
        signal.aborted || storedToken() !== previousToken
          ? interrupted
          : { session: null, error: authErrorMessage(error) }
      return { ...result, accountCreated: false }
    }

    const { email, password } = credentials
    const result = await authenticate(
      { email, password },
      signal,
      previousToken,
    )
    return { ...result, accountCreated: true }
  }

  function signInWithPassword(
    credentials: AuthCredentials,
    viewSignal: AbortSignal,
  ): Promise<AuthResult> {
    const previousToken = storedToken()
    const signal = AbortSignal.any([beginRequest(), viewSignal])
    return authenticate(credentials, signal, previousToken, true)
  }

  async function authenticate(
    credentials: AuthCredentials,
    signal: AbortSignal,
    previousToken: string | null,
    recoverUnverifiedSession = false,
  ): Promise<AuthResult> {
    if (signal.aborted || storedToken() !== previousToken) return interrupted
    let token: string | undefined
    try {
      token = await api.signIn(credentials, signal)
      const session = await verifySession(token, signal)
      if (signal.aborted || storedToken() !== previousToken) return interrupted
      window.localStorage.setItem(tokenKey, session.token)
      setState({ ...signedOut, session })
      return { session: { user: session.user }, error: null }
    } catch (error) {
      if (signal.aborted || storedToken() !== previousToken) return interrupted
      if (
        recoverUnverifiedSession &&
        token &&
        !isUnauthorized(error) &&
        tokenExpiry(token) > Date.now()
      ) {
        try {
          window.localStorage.setItem(tokenKey, token)
          setState({ ...signedOut, sessionError: unavailableMessage })
        } catch {
          return { session: null, error: unavailableMessage }
        }
      }
      return { session: null, error: authErrorMessage(error) }
    }
  }

  async function signOut() {
    try {
      window.localStorage.removeItem(tokenKey)
      pending.current?.abort()
      setState(signedOut)
      return null
    } catch {
      return 'Could not log out. Please try again.'
    }
  }

  async function updateDisplayName(displayName: string) {
    const session = state.session
    const token = storedToken()
    const signal = pending.current?.signal
    if (!session || !signal || signal.aborted || token !== session.token) {
      return 'Your session has changed. Please try again.'
    }
    if (savingProfile.current === signal)
      return 'A profile update is already in progress.'
    savingProfile.current = signal
    try {
      const user = await api.patchProfile(token, displayName, signal)
      if (signal.aborted || storedToken() !== token)
        return 'Your session has changed.'
      if (user.id !== session.user.id)
        return 'Could not update your username. Please try again.'
      setState({ ...signedOut, session: { ...session, user } })
      return null
    } catch (error) {
      if (!signal.aborted && isUnauthorized(error)) discardToken(token)
      if (error instanceof api.AuthApiError && error.publicMessage)
        return error.publicMessage
      return 'Could not update your username. Please try again.'
    } finally {
      if (savingProfile.current === signal) savingProfile.current = null
    }
  }

  return (
    <CurrentUserContext.Provider
      value={{
        session: state.session ? { user: state.session.user } : null,
        isLoading: state.isLoading,
        sessionError: state.sessionError,
        user: state.session?.user ?? null,
        retrySession,
        signUp,
        signInWithPassword,
        signOut,
        updateDisplayName,
        requestAuthenticated,
      }}
    >
      {children}
    </CurrentUserContext.Provider>
  )
}
