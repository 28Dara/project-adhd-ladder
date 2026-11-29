import { randomUUID } from 'node:crypto'
import { type ClientSession, mongo, Types } from 'mongoose'
import { Progress } from '../models/progress.js'
import { accountCalendar } from '../models/user.js'
import { accountDateKey, databaseAccountDate } from '../utils/account-date.js'
import {
  calendarDayIndex,
  closeProgress,
  type HealthLevels,
} from '../utils/close-progress.js'
import { HttpError } from '../utils/errors.js'

type Account = { id: string; createdAt: Date; timeZone: string }

type ResolveClosureHealth = (context: {
  owner: Types.ObjectId
  activeDate: string
  targetDate: string
  registeredOn: string
  session: ClientSession
}) => HealthLevels | Promise<HealthLevels>

function levelsWithoutHealthRecords({
  registeredOn,
}: Parameters<ResolveClosureHealth>[0]): HealthLevels {
  const registrationDay = calendarDayIndex(registeredOn)
  // Until 07-07 there are no Health writers. Apply DEC-03 for absent records.
  return {
    get(date) {
      const age = calendarDayIndex(date) - registrationDay
      return age === 0 ? 2 : age === 1 ? 1 : 0
    },
  }
}

async function readProgress(
  owner: Types.ObjectId,
  session: ClientSession | null = null,
) {
  const progress = await Progress.findOne({ owner }).session(session).lean()
  if (!progress)
    throw new Error('Progress is missing for the authenticated account.')
  return progress
}

function closureUnavailable() {
  return new HttpError(503, 'Progress closure is temporarily unavailable.')
}

export async function ensureCurrentProgress(
  { id, createdAt, timeZone }: Account,
  resolveHealth: ResolveClosureHealth = levelsWithoutHealthRecords,
) {
  const owner = new Types.ObjectId(id)
  const calendar = accountCalendar(timeZone)
  const today = () => accountDateKey(calendar, new Date())
  const current = await readProgress(owner)
  if (current.activeDate === today()) return current

  const registeredOn = accountDateKey(calendar, createdAt)
  const session = await Progress.startSession()
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      session.startTransaction({
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
      })
      try {
        const source = await readProgress(owner, session)
        const targetDate = today()
        if (source.activeDate === targetDate) {
          await session.abortTransaction()
          return source
        }

        const health = await resolveHealth({
          owner,
          activeDate: source.activeDate,
          targetDate,
          registeredOn,
          session,
        })
        const closed = closeProgress(source, targetDate, health)
        const saved = await Progress.findOneAndUpdate(
          {
            owner,
            activeDate: source.activeDate,
            revision: source.revision,
            $expr: { $eq: [databaseAccountDate(timeZone), targetDate] },
          },
          [
            {
              $replaceWith: {
                $mergeObjects: [
                  '$$ROOT',
                  {
                    $literal: {
                      ...closed,
                      revision: source.revision + 1,
                      dayToken: randomUUID(),
                    },
                  },
                ],
              },
            },
          ],
          { session, returnDocument: 'after', updatePipeline: true },
        ).lean()

        if (!saved) {
          await session.abortTransaction()
          continue
        }
        await session.commitTransaction()
        if (saved.activeDate === today()) return saved
      } catch (error) {
        if (session.inTransaction()) await session.abortTransaction()
        if (error instanceof mongo.MongoError) {
          if (error.hasErrorLabel('UnknownTransactionCommitResult')) {
            // A new request can read the committed state if this commit succeeded.
            throw closureUnavailable()
          }
          if (error.hasErrorLabel('TransientTransactionError')) continue
        }
        throw error
      }
    }
  } finally {
    await session.endSession()
  }
  throw closureUnavailable()
}
