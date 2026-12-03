import { mongo } from 'mongoose'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { Health } from '../models/health.js'
import { HttpError } from '../utils/errors.js'

export async function requireHealthIndexes(): Promise<void> {
  try {
    const indexes = await Health.collection.listIndexes().toArray()
    const fullIndexes = indexes.filter(
      (index) => !index.sparse && !index.partialFilterExpression,
    )
    const hasOwnerDate = fullIndexes.some(
      ({ key, unique }) =>
        Object.keys(key).join(',') === 'owner,date' &&
        key.owner === 1 &&
        key.date === 1 &&
        unique === true,
    )
    const hasTtl = fullIndexes.some(
      ({ key, expireAfterSeconds }) =>
        Object.keys(key).length === 1 &&
        key.expiresAt === 1 &&
        expireAfterSeconds === 0,
    )
    if (hasOwnerDate && hasTtl) return
  } catch (error) {
    if (!(
      error instanceof mongo.MongoServerError &&
      (error.code === 13 || error.code === 26)
    )) {
      throw error
    }
  }
  throw new HttpError(503, ERROR_MESSAGES.DATABASE_UNAVAILABLE)
}
