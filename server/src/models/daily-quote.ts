import { Schema, model } from 'mongoose'

export const maxQuoteTextLength = 2_048
export const maxQuoteAuthorLength = 256

const dailyQuoteSchema = new Schema(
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
      cast: false,
      match: /^\d{4}-\d{2}-\d{2}$/u,
    },
    providerId: {
      type: Number,
      required: true,
      cast: false,
      min: 1,
      validate: Number.isSafeInteger,
    },
    text: {
      type: String,
      required: true,
      cast: false,
      trim: true,
      maxlength: maxQuoteTextLength,
    },
    author: {
      type: String,
      required: true,
      cast: false,
      trim: true,
      maxlength: maxQuoteAuthorLength,
    },
    expiresAt: { type: Date, required: true, cast: false },
  },
  { versionKey: false, autoCreate: false, autoIndex: false },
)

dailyQuoteSchema.index({ owner: 1 }, { unique: true })
dailyQuoteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const DailyQuote = model('DailyQuote', dailyQuoteSchema)
