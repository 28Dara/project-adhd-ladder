import { randomUUID } from 'node:crypto'
import { type ClientSession, Types } from 'mongoose'
import {
  ERROR_MESSAGES,
  PROGRESS_MISSING_MESSAGE,
} from '../config/error-messages.js'
import { runProgressTransaction } from '../db/progress-transaction.js'
import { Progress } from '../models/progress.js'
import { accountCalendar } from '../models/user.js'
import { accountDateKey, databaseAccountDate } from '../utils/account-date.js'
import { closeProgress, type HealthLevels } from '../utils/close-progress.js'
import { resolveClosureHealth } from './health-history.js'

type Account = { id: string; createdAt: Date; timeZone: string }

type ResolveClosureHealth = (context: {
  owner: Types.ObjectId
  activeDate: string
  targetDate: string
  registeredOn: string
  session: ClientSession
}) => HealthLevels | Promise<HealthLevels>

async function readProgress(
  owner: Types.ObjectId,
  session: ClientSession | null = null,
) {
  const progress = await Progress.findOne({ owner }).session(session).lean()
  if (!progress) throw new Error(PROGRESS_MISSING_MESSAGE)
  return progress
}

export async function ensureCurrentProgress(
  { id, createdAt, timeZone }: Account,
  resolveHealth: ResolveClosureHealth = resolveClosureHealth,
) {
  const owner = new Types.ObjectId(id)
  const calendar = accountCalendar(timeZone)
  const today = () => accountDateKey(calendar, new Date())
  const current = await readProgress(owner)
  if (current.activeDate === today()) return current

  const registeredOn = accountDateKey(calendar, createdAt)
  return runProgressTransaction(
    async (session) => {
      const source = await readProgress(owner, session)
      const targetDate = today()
      if (source.activeDate === targetDate) return source

      const health = await resolveHealth({
        owner,
        activeDate: source.activeDate,
        targetDate,
        registeredOn,
        session,
      })
      const closed = closeProgress(source, targetDate, health)
      return Progress.findOneAndUpdate(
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
    },
    ERROR_MESSAGES.CLOSURE_UNAVAILABLE,
    (saved) => saved.activeDate === today(),
  )
}
