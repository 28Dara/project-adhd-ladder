import { requireHealthIndexes } from '../db/health-indexes.js'
import { runProgressTransaction } from '../db/progress-transaction.js'
import { Health, type HealthChecks, type HealthGoal } from '../models/health.js'
import { Progress } from '../models/progress.js'
import { accountCalendar } from '../models/user.js'
import { accountDateKey, databaseAccountDate } from '../utils/account-date.js'
import { shiftCalendarDate } from '../utils/close-progress.js'
import { dayChangedError } from '../utils/day-token.js'
import { ensureCurrentProgress } from './ensure-current-progress.js'
import {
  healthLevels,
  readHealthHistory,
  type HealthDay,
} from './health-history.js'

type Account = Parameters<typeof ensureCurrentProgress>[0]
type ProgressDay = { activeDate: string; dayToken: string }

function currentChecks(record?: HealthDay): HealthChecks {
  return {
    nutrition: record?.nutrition ?? false,
    sleep: record?.sleep ?? false,
    movement: record?.movement ?? false,
  }
}

function healthSnapshot(
  { activeDate: date, dayToken }: ProgressDay,
  registeredOn: string,
  history: readonly HealthDay[],
) {
  const record = history[0]?.date === date ? history[0] : undefined
  return {
    date,
    dayToken,
    checks: currentChecks(record),
    hasInteraction: Boolean(record),
    level: healthLevels(history, registeredOn).get(date),
  }
}

export async function getHealthToday(account: Account) {
  const progress = await ensureCurrentProgress(account)
  const registeredOn = accountDateKey(
    accountCalendar(account.timeZone),
    account.createdAt,
  )
  const history = await readHealthHistory(
    progress.owner,
    progress.activeDate,
    progress.activeDate,
  )
  return healthSnapshot(progress, registeredOn, history)
}

export async function setHealthGoal(
  account: Account,
  dayToken: string,
  goal: HealthGoal,
  checked: boolean,
) {
  const current = await ensureCurrentProgress(account)
  if (current.dayToken !== dayToken) throw dayChangedError()
  await requireHealthIndexes()

  const { owner, activeDate: date } = current
  const registeredOn = accountDateKey(
    accountCalendar(account.timeZone),
    account.createdAt,
  )
  const currentDay = {
    owner,
    activeDate: date,
    dayToken,
    $expr: { $eq: ['$activeDate', databaseAccountDate(account.timeZone)] },
  }
  const expiresOn = shiftCalendarDate(date, 7)

  return runProgressTransaction(async (session) => {
    const progress = await Progress.findOne(currentDay)
      .select('revision')
      .session(session)
      .lean()
    if (!progress) throw dayChangedError()

    const history = await readHealthHistory(owner, date, date, session)
    const record = history[0]?.date === date ? history[0] : undefined
    if (record?.[goal] === checked)
      return healthSnapshot(current, registeredOn, history)

    // A Health write must conflict with a closure that read an older snapshot.
    const updatedProgress = await Progress.updateOne(
      { ...currentDay, revision: progress.revision },
      { $inc: { revision: 1 } },
      { session },
    )
    if (updatedProgress.matchedCount !== 1) throw dayChangedError()

    const checks = { ...currentChecks(record), [goal]: checked }
    const saved = await Health.findOneAndUpdate(
      { owner, date },
      [
        {
          $set: {
            ...checks,
            expiresAt: {
              $dateFromString: {
                dateString: expiresOn,
                format: '%Y-%m-%d',
                timezone: account.timeZone,
              },
            },
          },
        },
      ],
      { session, upsert: true, returnDocument: 'after', updatePipeline: true },
    )
      .lean()
      .orFail()
    return healthSnapshot(current, registeredOn, [saved])
  }, 'Health is temporarily unavailable.')
}
