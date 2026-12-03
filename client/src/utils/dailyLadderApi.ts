import type { AuthenticatedRequest } from '../context/authContextValue'
import type { HealthGoalId } from '../types/health'

export type HealthToday = {
  date: string
  dayToken: string
  checks: Record<HealthGoalId, boolean>
  level: 0 | 1 | 2 | 3
  hasInteraction: boolean
}
export type QuoteToday = {
  date: string
  providerId: number
  text: string
  author: string
  expiresAt: string
}
export type HealthGoalChange = { goal: HealthGoalId; checked: boolean }

export type DailyResource<T, Change> = {
  read: (request: AuthenticatedRequest, signal: AbortSignal) => Promise<T>
  write: (
    request: AuthenticatedRequest,
    signal: AbortSignal,
    token: string,
    change: Change,
  ) => Promise<T>
  label: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object'
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(value)
}

function healthResponse(value: unknown): HealthToday {
  if (isRecord(value)) {
    const { date, dayToken, checks, level, hasInteraction } = value
    if (
      isDate(date) &&
      typeof dayToken === 'string' &&
      dayToken.trim() &&
      isRecord(checks) &&
      typeof checks.nutrition === 'boolean' &&
      typeof checks.sleep === 'boolean' &&
      typeof checks.movement === 'boolean' &&
      (level === 0 || level === 1 || level === 2 || level === 3) &&
      typeof hasInteraction === 'boolean'
    ) {
      const { nutrition, sleep, movement } = checks
      return {
        date,
        dayToken,
        checks: { nutrition, sleep, movement },
        level,
        hasInteraction,
      }
    }
  }
  throw new Error('Invalid Health response.')
}

function quoteResponse(value: unknown): QuoteToday {
  if (isRecord(value)) {
    const { date, providerId, text, author, expiresAt } = value
    if (
      isDate(date) &&
      typeof providerId === 'number' &&
      Number.isSafeInteger(providerId) &&
      providerId > 0 &&
      typeof text === 'string' &&
      text.trim() &&
      typeof author === 'string' &&
      author.trim() &&
      typeof expiresAt === 'string' &&
      Number.isFinite(Date.parse(expiresAt))
    )
      return { date, providerId, text, author, expiresAt }
  }
  throw new Error('Invalid quote response.')
}

const healthPath = '/health/today'
const quotePath = '/quotes/today'

export const healthResource: DailyResource<HealthToday, HealthGoalChange> = {
  label: 'Health',
  read: async (request, signal) =>
    healthResponse(await request(healthPath, signal)),
  write: async (request, signal, dayToken, body) =>
    healthResponse(
      await request(healthPath, signal, { method: 'PATCH', dayToken, body }),
    ),
}

export const quoteResource: DailyResource<QuoteToday | null, void> = {
  label: 'quote',
  read: async (request, signal) => {
    const value = await request(quotePath, signal)
    return value === null ? null : quoteResponse(value)
  },
  write: async (request, signal, dayToken) =>
    quoteResponse(
      await request(quotePath, signal, { method: 'POST', dayToken }),
    ),
}
