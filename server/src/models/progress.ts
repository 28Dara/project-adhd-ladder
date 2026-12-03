import { Schema, model } from 'mongoose'
import { MAX_LADDER_CARDS, MIN_LADDER_CARDS } from '../config/constants.js'
import { normalizeCardTitle } from '../utils/card-title.js'

const nonnegativeInteger = {
  type: Number,
  required: true,
  cast: false,
  min: 0,
  validate: {
    validator: Number.isSafeInteger,
    message: 'Expected a safe integer.',
  },
} as const

const requiredBoolean = { type: Boolean, required: true, cast: false } as const

const cardSchema = new Schema({
  _id: { type: Schema.Types.ObjectId, required: true, auto: true, cast: false },
  title: {
    type: String,
    required: true,
    cast: false,
    set: (value: unknown) =>
      typeof value === 'string' ? normalizeCardTitle(value) : value,
  },
  checked: requiredBoolean,
})

const ladderSchema = new Schema(
  {
    cards: {
      type: [cardSchema],
      required: true,
      default: undefined,
      castNonArrays: false,
      validate: {
        validator: (cards: unknown[]) =>
          cards.length >= MIN_LADDER_CARDS &&
          cards.length <= MAX_LADDER_CARDS &&
          cards.every(Boolean),
        message: 'A ladder must contain one to four non-null cards.',
      },
    },
    totalSteps: nonnegativeInteger,
  },
  { _id: false },
)

const lifeSchema = new Schema(
  {
    streakDays: nonnegativeInteger,
    lastClosedTotal: nonnegativeInteger,
    previousDayHadSteps: requiredBoolean,
  },
  { _id: false },
)

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value) || value.startsWith('0000')) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
}

const progressSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      required: true,
      immutable: true,
      cast: false,
    },
    activeDate: {
      type: String,
      required: true,
      cast: false,
      validate: { validator: isCalendarDate, message: 'Expected YYYY-MM-DD.' },
    },
    dayToken: { type: String, required: true, cast: false, trim: true },
    revision: nonnegativeInteger,
    activities: { type: ladderSchema, required: true },
    learning: { type: ladderSchema, required: true },
    life: { type: lifeSchema, required: true },
  },
  { versionKey: false, autoCreate: false, autoIndex: false },
)

progressSchema.pre('validate', function () {
  const cards = [
    ...(this.activities?.cards ?? []),
    ...(this.learning?.cards ?? []),
  ]
  const ids = cards.flatMap((card) =>
    card?._id ? [card._id.toHexString()] : [],
  )

  if (new Set(ids).size !== ids.length) {
    this.invalidate(
      'learning.cards',
      'Card IDs must be unique within Progress.',
    )
  }
})

progressSchema.index({ owner: 1 }, { unique: true })
progressSchema.index({ 'activities.cards._id': 1 })
progressSchema.index({ 'learning.cards._id': 1 })

export const Progress = model('Progress', progressSchema)
