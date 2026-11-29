import { Schema, model } from 'mongoose'

export const emailPattern =
  /^(?=[^@]{1,64}@)[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u
export const emailMaxLength = 254
export const displayNameMaxLength = 15

export function accountCalendar(timeZone: string): Intl.DateTimeFormat {
  if (!/^[A-Za-z]/u.test(timeZone))
    throw new RangeError('Expected a named time zone.')

  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    calendar: 'iso8601',
    numberingSystem: 'latn',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

function isTimeZone(value: string): boolean {
  try {
    accountCalendar(value)
    return true
  } catch {
    return false
  }
}

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      cast: false,
      trim: true,
      lowercase: true,
      match: emailPattern,
      maxlength: emailMaxLength,
    },
    passwordHash: {
      type: String,
      required: true,
      cast: false,
      select: false,
      match: /^\$2[ab]\$\d{2}\$[./A-Za-z0-9]{53}$/u,
    },
    displayName: {
      type: String,
      required: true,
      cast: false,
      trim: true,
      maxlength: displayNameMaxLength,
    },
    createdAt: { type: Date, required: true, cast: false, immutable: true },
    timeZone: {
      type: String,
      required: true,
      cast: false,
      immutable: true,
      validate: {
        validator: isTimeZone,
        message: 'Expected a named time zone.',
      },
    },
  },
  { versionKey: false, autoCreate: false, autoIndex: false },
)

userSchema.index({ email: 1 }, { unique: true })

export const User = model('User', userSchema)
