import {
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_CHARACTERS,
} from '../config/constants.js'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { emailMaxLength, emailPattern } from '../models/user.js'
import { HttpError } from './errors.js'

export function readAuthBody(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, ERROR_MESSAGES.JSON_OBJECT_REQUIRED)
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
    throw new HttpError(400, ERROR_MESSAGES.INVALID_EMAIL)
  }
  if (
    typeof password !== 'string' ||
    Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES ||
    [...password].length < MIN_PASSWORD_CHARACTERS
  ) {
    throw new HttpError(400, ERROR_MESSAGES.INVALID_PASSWORD)
  }
  return { email: normalizedEmail, password }
}
