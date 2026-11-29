import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { requireSignupIndexes } from '../db/signup-indexes.js'
import { User } from '../models/user.js'
import { bcryptCost } from '../utils/credentials.js'
import { databaseUnavailableMessage, HttpError } from '../utils/errors.js'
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
  const passwordHash = await bcrypt.hash(password, bcryptCost)
  const createdAt = new Date()
  const timeZone = calendar.resolvedOptions().timeZone
  const parts = calendar.formatToParts(createdAt)
  const [year, month, day] = ['year', 'month', 'day'].map(
    (part) => parts.find(({ type }) => type === part)?.value,
  )
  const activeDate = `${year}-${month}-${day}`

  if (User.db.readyState !== mongoose.STATES.connected) {
    throw new HttpError(503, databaseUnavailableMessage)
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
        throw new HttpError(409, 'An account with this email already exists.')
      }
      throw error
    }

    if (!(await initializeProgress(user._id, activeDate, session))) {
      throw new Error('Initial Progress already exists for the new account.')
    }

    return toUserProfile(user)
  })
}
