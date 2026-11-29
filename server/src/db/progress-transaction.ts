import { type ClientSession, mongo } from 'mongoose'
import { Progress } from '../models/progress.js'
import { HttpError } from '../utils/errors.js'

export async function runProgressTransaction<T>(
  work: (session: ClientSession) => Promise<T | null>,
  unavailableMessage: string,
  isCurrent: (committed: T) => boolean = () => true,
): Promise<T> {
  const session = await Progress.startSession()
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      session.startTransaction({
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
      })
      try {
        const result = await work(session)
        if (result === null) {
          await session.abortTransaction()
          continue
        }
        await session.commitTransaction()
        if (isCurrent(result)) return result
      } catch (error) {
        if (session.inTransaction()) await session.abortTransaction()
        if (error instanceof mongo.MongoError) {
          if (error.hasErrorLabel('UnknownTransactionCommitResult')) {
            throw new HttpError(503, unavailableMessage)
          }
          if (error.hasErrorLabel('TransientTransactionError')) continue
        }
        throw error
      }
    }
  } finally {
    await session.endSession()
  }
  throw new HttpError(503, unavailableMessage)
}
