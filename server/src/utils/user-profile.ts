import type { Types } from 'mongoose'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { displayNameMaxLength } from '../models/user.js'
import { HttpError } from './errors.js'

type UserProfileFields = {
  _id: Types.ObjectId
  email: string
  displayName: string
  createdAt: Date
  timeZone: string
}

export const userProfileFields = '_id email displayName createdAt timeZone'

export function toUserProfile(user: UserProfileFields) {
  return {
    id: user._id.toHexString(),
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt,
    timeZone: user.timeZone,
  }
}

export function readDisplayName(value: unknown): string {
  const displayName = typeof value === 'string' ? value.trim() : ''
  if (!displayName || displayName.length > displayNameMaxLength) {
    throw new HttpError(
      400,
      ERROR_MESSAGES.INVALID_DISPLAY_NAME(displayNameMaxLength),
    )
  }
  return displayName
}
