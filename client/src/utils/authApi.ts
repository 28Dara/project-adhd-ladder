import type {
  AuthCredentials,
  SignUpCredentials,
  UserProfile,
} from '../context/authContextValue'

export class AuthApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly publicMessage?: string

  constructor(status: number, code?: string, publicMessage?: string) {
    super('API request failed.')
    this.status = status
    this.code = code
    this.publicMessage = publicMessage
  }
}

const credentialMessages = [
  'A JSON object is required.',
  'A valid email is required.',
]
const invalidPasswordMessage =
  /^Password must have at least [1-9]\d{0,2} characters and at most [1-9]\d{0,2} UTF-8 bytes\.$/u

// The API message is displayed only when it matches the public contract for the request.
const publicAuthMessages: Record<string, Partial<Record<number, string[]>>> = {
  'POST /signup': {
    400: [
      ...credentialMessages,
      'Display name must contain 1 to 15 characters.',
      'A valid time zone is required.',
    ],
    409: ['An account with this email already exists.'],
    429: ['Too many signup attempts. Try again later.'],
  },
  'POST /signin': {
    400: credentialMessages,
    401: ['Invalid email or password.'],
    429: ['Too many sign-in attempts. Try again later.'],
  },
  'PATCH /users/me': {
    400: [
      'Only displayName can be updated.',
      'Display name must contain 1 to 15 characters.',
    ],
  },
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
    const { status } = response
    const requestKey = `${method} ${path}`
    const allowed = publicAuthMessages[requestKey]?.[status]
    const error: unknown =
      allowed || status === 409 ? await response.json().catch(() => null) : null
    if (typeof error !== 'object' || error === null)
      throw new AuthApiError(status)
    const code =
      'code' in error && typeof error.code === 'string' ? error.code : undefined
    const message = 'message' in error ? error.message : undefined
    if (code === 'INVALID_PASSWORD') {
      if (
        status === 400 &&
        (requestKey === 'POST /signup' || requestKey === 'POST /signin') &&
        typeof message === 'string' &&
        invalidPasswordMessage.test(message)
      ) {
        throw new AuthApiError(status, code, message)
      }
      throw new AuthApiError(status)
    }

    const publicMessage =
      typeof message === 'string' && allowed?.includes(message)
        ? message
        : undefined
    throw new AuthApiError(
      status,
      status === 409 ? code : undefined,
      publicMessage,
    )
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
