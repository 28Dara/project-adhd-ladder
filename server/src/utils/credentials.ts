import { emailMaxLength, emailPattern } from '../models/user.js'
import { HttpError } from './errors.js'

export const bcryptCost = 10

export function readAuthBody(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'A JSON object is required.')
  }
  return body as Record<string, unknown>
}

export function readCredentials({ email, password }: Record<string, unknown>) {
  const normalizedEmail =
    typeof email === 'string' ? email.trim().toLowerCase() : ''
  if (
    normalizedEmail.length > emailMaxLength ||
    !emailPattern.test(normalizedEmail)
  ) {
    throw new HttpError(400, 'A valid email is required.')
  }
  if (
    typeof password !== 'string' ||
    Buffer.byteLength(password, 'utf8') > 72 ||
    [...password].length < 6
  ) {
    throw new HttpError(
      400,
      'Password must have at least 6 characters and at most 72 UTF-8 bytes.',
    )
  }
  return { email: normalizedEmail, password }
}
