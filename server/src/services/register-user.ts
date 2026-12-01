import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { BCRYPT_COST } from '../config/constants.js'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { requireSignupIndexes } from '../db/signup-indexes.js'
import { User } from '../models/user.js'
import { accountDateKey } from '../utils/account-date.js'
import { HttpError } from '../utils/errors.js'
import { toUserProfile } from '../utils/user-profile.js'
import { initializeProgress } from './initialize-progress.js'

type SignupInput = {
  email: string
  password: string
  displayName: string
  calendar: Intl.DateTimeFormat
}

export async function registerUser({
  email,
  password,
  displayName,
  calendar,
}: SignupInput) {
  await requireSignupIndexes()
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST)
  const createdAt = new Date()
  const timeZone = calendar.resolvedOptions().timeZone
  const activeDate = accountDateKey(calendar, createdAt)

  if (User.db.readyState !== mongoose.STATES.connected) {
    throw new HttpError(503, ERROR_MESSAGES.DATABASE_UNAVAILABLE)
  }
  return User.db.transaction(async (session) => {
    const user = new User({
      email,
      passwordHash,
      displayName,
      timeZone,
      createdAt,
    })
    try {
      await user.save({ session })
    } catch (error) {
      if (
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000 &&
        error.keyPattern?.email === 1
      ) {
        throw new HttpError(409, ERROR_MESSAGES.ACCOUNT_EXISTS)
      }
      throw error
    }

    if (!(await initializeProgress(user._id, activeDate, session))) {
      throw new Error('Initial Progress already exists for the new account.')
    }

    return toUserProfile(user)
  })
}
