import type { RequestHandler } from 'express'
import {
  accountCalendar,
  displayNameMaxLength,
  emailMaxLength,
  emailPattern,
} from '../models/user.js'
import { registerUser } from '../services/register-user.js'
import { HttpError } from '../utils/errors.js'

export const signup: RequestHandler = async (request, response) => {
  const body: unknown = request.body
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'A JSON signup object is required.')
  }

  const { email, password, displayName, timeZone } = body as Record<
    string,
    unknown
  >
  const normalizedEmail =
    typeof email === 'string' ? email.trim().toLowerCase() : ''
  const normalizedName =
    typeof displayName === 'string' ? displayName.trim() : ''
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
  if (!normalizedName || normalizedName.length > displayNameMaxLength) {
    throw new HttpError(
      400,
      `Display name must contain 1 to ${displayNameMaxLength} characters.`,
    )
  }
  if (typeof timeZone !== 'string')
    throw new HttpError(400, 'A valid time zone is required.')

  let calendar: Intl.DateTimeFormat
  try {
    calendar = accountCalendar(timeZone.trim())
  } catch {
    throw new HttpError(400, 'A valid time zone is required.')
  }

  const user = await registerUser({
    email: normalizedEmail,
    password,
    displayName: normalizedName,
    calendar,
  })
  response.status(201).json(user)
}
