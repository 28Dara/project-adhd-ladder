import type { InferSchemaType, Types } from 'mongoose'
import type { Progress } from '../models/progress.js'

type Ladder = {
  cards: readonly { _id: Types.ObjectId; title: string; checked: boolean }[]
  totalSteps: number
}

type SnapshotSource = Pick<
  InferSchemaType<typeof Progress.schema>,
  'activeDate' | 'dayToken' | 'revision' | 'life'
> & { activities: Ladder; learning: Ladder }

function ladderSnapshot({ cards, totalSteps }: Ladder) {
  return {
    cards: cards.map(({ _id, title, checked }) => ({
      id: _id.toHexString(),
      title,
      checked,
    })),
    todaySteps: cards.filter(({ checked }) => checked).length,
    totalSteps,
  }
}

export type ProgressSnapshot = ReturnType<typeof toProgressSnapshot>

export function toProgressSnapshot(progress: SnapshotSource) {
  const activities = ladderSnapshot(progress.activities)
  const learning = ladderSnapshot(progress.learning)
  const { streakDays, lastClosedTotal, previousDayHadSteps } = progress.life

  return {
    activeDate: progress.activeDate,
    dayToken: progress.dayToken,
    revision: progress.revision,
    activities,
    learning,
    life: {
      todaySteps: activities.todaySteps + learning.todaySteps,
      totalSteps: activities.totalSteps + learning.totalSteps,
      streakDays,
      lastClosedTotal,
      previousDayHadSteps,
    },
  }
}
