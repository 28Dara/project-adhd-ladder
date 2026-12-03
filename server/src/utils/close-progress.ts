// Health levels run from red (0) to green (3).
export type HealthLevel = 0 | 1 | 2 | 3
export type HealthLevels = Pick<ReadonlyMap<string, HealthLevel>, 'get'>

type Ladder<CardId> = Readonly<{
  cards: readonly Readonly<{ _id: CardId; title: string; checked: boolean }>[]
  totalSteps: number
}>

type ProgressToClose<CardId> = Readonly<{
  activeDate: string
  activities: Ladder<CardId>
  learning: Ladder<CardId>
  life: Readonly<{
    streakDays: number
    lastClosedTotal: number
    previousDayHadSteps: boolean
  }>
}>

const dayMilliseconds = 86_400_000

export function calendarDayIndex(date: string): number {
  // UTC is used only to measure distance between already-resolved calendar dates.
  const instant = Date.parse(`${date}T00:00:00.000Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}$/u.test(date) ||
    date.startsWith('0000') ||
    !Number.isFinite(instant) ||
    new Date(instant).toISOString().slice(0, 10) !== date
  ) {
    throw new RangeError('Expected a valid calendar date in YYYY-MM-DD format.')
  }
  return instant / dayMilliseconds
}

export function shiftCalendarDate(date: string, days: number): string {
  return new Date((calendarDayIndex(date) + days) * dayMilliseconds)
    .toISOString()
    .slice(0, 10)
}

function closeLadder<CardId>(ladder: Ladder<CardId>): Ladder<CardId> {
  return {
    cards: ladder.cards.map((card) => ({ ...card, checked: false })),
    totalSteps:
      ladder.totalSteps + ladder.cards.filter(({ checked }) => checked).length,
  }
}

function protectsRest(day: string, levels: HealthLevels): boolean {
  const level = levels.get(day)
  if (level === undefined)
    throw new RangeError(`Expected a Health level for ${day}.`)
  return level === 2 || level === 3
}

export function closeProgress<CardId>(
  progress: ProgressToClose<CardId>,
  targetDate: string,
  healthByDate: HealthLevels,
): ProgressToClose<CardId> {
  const activeDay = calendarDayIndex(progress.activeDate)
  const daysClosed = calendarDayIndex(targetDate) - activeDay
  if (daysClosed === 0) return progress
  if (daysClosed < 0)
    throw new RangeError('Cannot close Progress to an earlier date.')

  const activities = closeLadder(progress.activities)
  const learning = closeLadder(progress.learning)
  const totalSteps = activities.totalSteps + learning.totalSteps
  const priorTotal =
    progress.activities.totalSteps + progress.learning.totalSteps
  const hadSteps = totalSteps > priorTotal
  let streakDays = 0

  if (daysClosed === 1) {
    if (hadSteps) {
      streakDays = progress.life.streakDays + 1
    } else if (
      progress.life.previousDayHadSteps &&
      protectsRest(progress.activeDate, healthByDate)
    ) {
      streakDays = progress.life.streakDays
    }
  } else if (daysClosed === 2 && hadSteps) {
    const restDate = shiftCalendarDate(progress.activeDate, 1)
    if (protectsRest(restDate, healthByDate))
      streakDays = progress.life.streakDays + 1
  }
  // Two or more intervening days without steps always end the streak.

  return {
    activeDate: targetDate,
    activities,
    learning,
    life: {
      streakDays,
      lastClosedTotal: totalSteps,
      previousDayHadSteps: daysClosed === 1 && hadSteps,
    },
  }
}
