import { Schema, model } from 'mongoose'

export const healthGoals = ['nutrition', 'sleep', 'movement'] as const
export type HealthGoal = (typeof healthGoals)[number]
export type HealthChecks = Record<HealthGoal, boolean>

const requiredBoolean = { type: Boolean, required: true, cast: false } as const

const healthSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      required: true,
      immutable: true,
      cast: false,
    },
    date: {
      type: String,
      required: true,
      immutable: true,
      cast: false,
      match: /^\d{4}-\d{2}-\d{2}$/u,
    },
    nutrition: requiredBoolean,
    sleep: requiredBoolean,
    movement: requiredBoolean,
    expiresAt: { type: Date, required: true, cast: false },
  },
  { versionKey: false, autoCreate: false, autoIndex: false },
)

healthSchema.index({ owner: 1, date: 1 }, { unique: true })
healthSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const Health = model('Health', healthSchema)
