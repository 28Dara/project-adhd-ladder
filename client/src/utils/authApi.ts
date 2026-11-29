import type {
  AuthCredentials,
  SignUpCredentials,
  UserProfile,
} from '../context/authContextValue'

export class AuthApiError extends Error {
  readonly status: number
  readonly code?: string

  constructor(status: number, code?: string) {
    super('API request failed.')
    this.status = status
    this.code = code
  }
}

const apiBase = (import.meta.env.VITE_API_URL?.trim() || '/api').replace(
  /\/+$/u,
  '',
)
// Hosted requests may wait for the API to wake after idle time.
const requestTimeoutMs = /^https?:\/\//iu.test(apiBase) ? 90_000 : 10_000

export type ApiOptions = { method?: string; body?: object; dayToken?: string }

export async function request(
  path: string,
  signal: AbortSignal,
  {
    token,
    method = 'GET',
    body,
    dayToken,
  }: ApiOptions & { token?: string } = {},
): Promise<unknown> {
  const headers = new Headers()
  if (body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (dayToken) headers.set('X-Day-Token', dayToken)

  const response = await fetch(`${apiBase}${path}`, {
    method,
    headers,
    body: body && JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(requestTimeoutMs)]),
    credentials: 'omit',
    redirect: 'error',
  })
  if (!response.ok) {
    const error: unknown =
      response.status === 409 ? await response.json().catch(() => null) : null
    const code =
      error &&
      typeof error === 'object' &&
      'code' in error &&
      typeof error.code === 'string'
        ? error.code
        : undefined
    throw new AuthApiError(response.status, code)
  }
  return response.json()
}

function readProfile(body: unknown): UserProfile {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('id' in body) ||
    typeof body.id !== 'string' ||
    !/^[a-f0-9]{24}$/u.test(body.id) ||
    !('displayName' in body) ||
    typeof body.displayName !== 'string' ||
    !('email' in body) ||
    typeof body.email !== 'string' ||
    !('timeZone' in body) ||
    typeof body.timeZone !== 'string' ||
    !('createdAt' in body) ||
    typeof body.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(body.createdAt))
  ) {
    throw new Error('Invalid profile response.')
  }

  const { id, email, displayName, timeZone, createdAt } = body
  return { id, email, displayName, timeZone, createdAt }
}

export async function signUp(
  credentials: SignUpCredentials,
  signal: AbortSignal,
) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return readProfile(
    await request('/signup', signal, {
      method: 'POST',
      body: { ...credentials, timeZone },
    }),
  )
}

export async function signIn(
  body: AuthCredentials,
  signal: AbortSignal,
): Promise<string> {
  const result = await request('/signin', signal, { method: 'POST', body })
  if (
    typeof result !== 'object' ||
    !result ||
    !('token' in result) ||
    typeof result.token !== 'string'
  ) {
    throw new Error('Invalid sign-in response.')
  }
  return result.token
}

export async function getProfile(token: string, signal: AbortSignal) {
  return readProfile(await request('/users/me', signal, { token }))
}

export async function patchProfile(
  token: string,
  displayName: string,
  signal: AbortSignal,
) {
  return readProfile(
    await request('/users/me', signal, {
      token,
      method: 'PATCH',
      body: { displayName },
    }),
  )
}
