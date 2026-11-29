import type { AuthenticatedRequest } from '../context/authContextValue'
import type { TaskLadder } from '../types/task'

type Card = { id: string; title: string; checked: boolean }
type Steps = { todaySteps: number; totalSteps: number }
type Ladder = Steps & { cards: Card[] }
type Life = Steps & {
  streakDays: number
  lastClosedTotal: number
  previousDayHadSteps: boolean
}

export interface ProgressSnapshot {
  activeDate: string
  dayToken: string
  revision: number
  activities: Ladder
  learning: Ladder
  life: Life
}

export type CardChange =
  | { kind: 'create'; ladder: TaskLadder; title: string }
  | { kind: 'rename'; ladder: TaskLadder; id: string; title: string }
  | { kind: 'check'; ladder: TaskLadder; id: string; checked: boolean }
  | { kind: 'delete'; ladder: TaskLadder; id: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isCard(value: unknown): value is Card {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.checked === 'boolean'
  )
}

function hasSteps(value: Record<string, unknown>): boolean {
  return isCount(value.todaySteps) && isCount(value.totalSteps)
}

function isLadder(value: unknown): value is Ladder {
  return (
    isRecord(value) &&
    hasSteps(value) &&
    Array.isArray(value.cards) &&
    value.cards.every(isCard)
  )
}

function isLife(value: unknown): value is Life {
  return (
    isRecord(value) &&
    hasSteps(value) &&
    isCount(value.streakDays) &&
    isCount(value.lastClosedTotal) &&
    typeof value.previousDayHadSteps === 'boolean'
  )
}

function parseSnapshot(value: unknown): ProgressSnapshot {
  if (
    !isRecord(value) ||
    typeof value.activeDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/u.test(value.activeDate) ||
    typeof value.dayToken !== 'string' ||
    !value.dayToken.trim() ||
    !isCount(value.revision) ||
    !isLadder(value.activities) ||
    !isLadder(value.learning) ||
    !isLife(value.life)
  ) {
    throw new Error('Invalid Progress response.')
  }
  return {
    activeDate: value.activeDate,
    dayToken: value.dayToken,
    revision: value.revision,
    activities: value.activities,
    learning: value.learning,
    life: value.life,
  }
}

export async function getProgress(
  request: AuthenticatedRequest,
  signal: AbortSignal,
) {
  return parseSnapshot(await request('/progress', signal))
}

export async function changeCard(
  request: AuthenticatedRequest,
  change: CardChange,
  dayToken: string,
  signal: AbortSignal,
) {
  const base = `/progress/${change.ladder}/cards`
  if (change.kind === 'create') {
    return parseSnapshot(
      await request(base, signal, {
        method: 'POST',
        body: { title: change.title },
        dayToken,
      }),
    )
  }
  const card = `${base}/${encodeURIComponent(change.id)}`
  switch (change.kind) {
    case 'rename':
      return parseSnapshot(
        await request(card, signal, {
          method: 'PATCH',
          body: { title: change.title },
          dayToken,
        }),
      )
    case 'check':
      return parseSnapshot(
        await request(`${card}/check`, signal, {
          method: 'PUT',
          body: { checked: change.checked },
          dayToken,
        }),
      )
    case 'delete':
      return parseSnapshot(
        await request(card, signal, { method: 'DELETE', dayToken }),
      )
  }
}
