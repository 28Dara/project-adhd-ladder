import type { RequestHandler } from 'express'
import { accountCalendar, displayNameMaxLength } from '../models/user.js'
import { registerUser } from '../services/register-user.js'
import { readAuthBody, readCredentials } from '../utils/credentials.js'
import { HttpError } from '../utils/errors.js'

export const signup: RequestHandler = async (request, response) => {
  const body = readAuthBody(request.body)
  const credentials = readCredentials(body)
  const { displayName, timeZone } = body
  const normalizedName =
    typeof displayName === 'string' ? displayName.trim() : ''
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
    ...credentials,
    displayName: normalizedName,
    calendar,
  })
  response.status(201).json(user)
}
