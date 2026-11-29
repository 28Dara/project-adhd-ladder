import type { ClientSession, Types } from 'mongoose'
import { Health, healthGoals, type HealthChecks } from '../models/health.js'
import {
  calendarDayIndex,
  shiftCalendarDate,
  type HealthLevel,
  type HealthLevels,
} from '../utils/close-progress.js'

export type HealthDay = HealthChecks & { date: string }

const levels = [0, 1, 2, 3] as const

export function healthLevels(
  history: readonly HealthDay[],
  registeredOn: string,
) {
  const registrationDay = calendarDayIndex(registeredOn)
  return {
    get(date: string): HealthLevel {
      const day = calendarDayIndex(date)
      // History is newest first. A record with all goals unchecked still takes precedence.
      const latest = history.find((entry) => entry.date <= date)
      if (latest) {
        const checked = healthGoals.filter((goal) => latest[goal]).length
        return levels[
          Math.max(0, checked - (day - calendarDayIndex(latest.date)))
        ]
      }
      const age = day - registrationDay
      return age === 0 ? 2 : age === 1 ? 1 : 0
    },
  }
}

export function readHealthHistory(
  owner: Types.ObjectId,
  firstDate: string,
  lastDate: string,
  session: ClientSession | null = null,
) {
  return Health.find({
    owner,
    date: { $gte: shiftCalendarDate(firstDate, -2), $lte: lastDate },
    expiresAt: { $gt: new Date() },
  })
    .select('date nutrition sleep movement -_id')
    .sort({ date: -1 })
    .session(session)
    .lean()
}

export async function resolveClosureHealth({
  owner,
  activeDate,
  targetDate,
  registeredOn,
  session,
}: {
  owner: Types.ObjectId
  activeDate: string
  targetDate: string
  registeredOn: string
  session: ClientSession
}): Promise<HealthLevels> {
  if (calendarDayIndex(targetDate) - calendarDayIndex(activeDate) > 2) {
    return healthLevels([], registeredOn)
  }
  const history = await readHealthHistory(
    owner,
    activeDate,
    shiftCalendarDate(targetDate, -1),
    session,
  )
  return healthLevels(history, registeredOn)
}
