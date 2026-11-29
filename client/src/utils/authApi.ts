import type {
  AuthCredentials,
  SignUpCredentials,
  UserProfile,
} from '../context/authContextValue'

export class AuthApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super('Authentication request failed.')
    this.status = status
  }
}

const apiBase = (import.meta.env.VITE_API_URL?.trim() || '/api').replace(
  /\/+$/u,
  '',
)

async function request(
  path: string,
  signal: AbortSignal,
  {
    token,
    method = 'GET',
    body,
  }: { token?: string; method?: string; body?: object } = {},
): Promise<unknown> {
  const headers = new Headers()
  if (body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${apiBase}${path}`, {
    method,
    headers,
    body: body && JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
    credentials: 'omit',
    redirect: 'error',
  })
  if (!response.ok) throw new AuthApiError(response.status)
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
