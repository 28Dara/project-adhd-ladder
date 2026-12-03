import mongoose, { type mongo } from 'mongoose'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { Progress } from '../models/progress.js'
import { User } from '../models/user.js'
import { HttpError } from '../utils/errors.js'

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

export async function requireSignupIndexes(): Promise<void> {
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
  throw new HttpError(503, ERROR_MESSAGES.DATABASE_UNAVAILABLE)
}
