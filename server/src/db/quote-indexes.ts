import { mongo } from 'mongoose'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { DailyQuote } from '../models/daily-quote.js'
import { HttpError } from '../utils/errors.js'

export async function requireQuoteIndexes(): Promise<void> {
  try {
    const indexes = await DailyQuote.collection.listIndexes().toArray()
    const fullIndexes = indexes.filter(
      ({ key, sparse, partialFilterExpression }) =>
        Object.keys(key).length === 1 && !sparse && !partialFilterExpression,
    )
    if (
      fullIndexes.some(
        ({ key, unique }) => key.owner === 1 && unique === true,
      ) &&
      fullIndexes.some(
        ({ key, expireAfterSeconds }) =>
          key.expiresAt === 1 && expireAfterSeconds === 0,
      )
    )
      return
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
