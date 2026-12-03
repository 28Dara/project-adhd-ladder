import { randomUUID } from 'node:crypto'
import type { ClientSession, Types } from 'mongoose'
import { Progress } from '../models/progress.js'

const initialActivities = ['Gym', 'Read my Book', 'Guitar Practice']
const initialLearning = [
  'Learned something new',
  'Studied a language',
  'Studied music theory',
]

function seedLadder(titles: string[]) {
  return {
    cards: titles.map((title) => ({ title, checked: false })),
    totalSteps: 0,
  }
}

// Create the collection and indexes before registration transactions start.
export async function initializeProgress(
  owner: Types.ObjectId,
  activeDate: string,
  session?: ClientSession,
): Promise<boolean> {
  const seed = new Progress({
    owner,
    activeDate,
    dayToken: randomUUID(),
    revision: 0,
    activities: seedLadder(initialActivities),
    learning: seedLadder(initialLearning),
    life: { streakDays: 0, lastClosedTotal: 0, previousDayHadSteps: false },
  })
  await seed.validate()

  const { dayToken, revision, activities, learning, life } = seed.toObject()
  const result = await Progress.updateOne(
    { owner },
    {
      $setOnInsert: {
        activeDate,
        dayToken,
        revision,
        activities,
        learning,
        life,
      },
    },
    { upsert: true, session, setDefaultsOnInsert: false },
  )

  return result.upsertedCount === 1
}
