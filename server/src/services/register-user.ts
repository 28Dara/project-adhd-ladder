import bcrypt from 'bcrypt'
import mongoose, { type mongo } from 'mongoose'
import { Progress } from '../models/progress.js'
import { User } from '../models/user.js'
import { bcryptCost } from '../utils/credentials.js'
import { databaseUnavailableMessage, HttpError } from '../utils/errors.js'
import { initializeProgress } from './initialize-progress.js'

type SignupInput = {
  email: string
  password: string
  displayName: string
  calendar: Intl.DateTimeFormat
}

function hasIndex(
  indexes: mongo.IndexDescriptionInfo[],
  field: string,
  unique = false,
) {
  return indexes.some(
    (index) =>
      index.key[field] === 1 &&
      Object.keys(index.key).length === 1 &&
      Boolean(index.unique) === unique &&
      !index.sparse &&
      !index.partialFilterExpression,
  )
}

async function requireSignupIndexes(): Promise<void> {
  try {
    const [userIndexes, progressIndexes] = await Promise.all([
      User.collection.listIndexes().toArray(),
      Progress.collection.listIndexes().toArray(),
    ])
    if (
      hasIndex(userIndexes, 'email', true) &&
      hasIndex(progressIndexes, 'owner', true) &&
      hasIndex(progressIndexes, 'activities.cards._id') &&
      hasIndex(progressIndexes, 'learning.cards._id')
    )
      return
  } catch (error) {
    // MongoDB codes 13 and 26 mean Unauthorized and NamespaceNotFound.
    if (!(
      error instanceof mongoose.mongo.MongoServerError &&
      (error.code === 13 || error.code === 26)
    ))
      throw error
  }
  throw new HttpError(503, databaseUnavailableMessage)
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

    return {
      id: user._id.toHexString(),
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt,
      timeZone: user.timeZone,
    }
  })
}
