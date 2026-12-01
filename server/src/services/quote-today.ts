import { type ClientSession, Types } from 'mongoose'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { runProgressTransaction } from '../db/progress-transaction.js'
import { requireQuoteIndexes } from '../db/quote-indexes.js'
import { DailyQuote } from '../models/daily-quote.js'
import { Progress } from '../models/progress.js'
import { accountCalendar } from '../models/user.js'
import {
  accountDateKey,
  databaseAccountDate,
  databaseAccountMidnight,
} from '../utils/account-date.js'
import { shiftCalendarDate } from '../utils/close-progress.js'
import { dayChangedError } from '../utils/day-token.js'
import { ensureCurrentProgress } from './ensure-current-progress.js'
import { fetchRandomQuote } from './fetch-random-quote.js'

type Account = Parameters<typeof ensureCurrentProgress>[0]

async function readQuote(
  owner: Types.ObjectId,
  date: string,
  session: ClientSession | null = null,
) {
  return DailyQuote.findOne({ owner, date, expiresAt: { $gt: new Date() } })
    .select('date providerId text author expiresAt -_id')
    .session(session)
    .lean()
}

function quoteSnapshot({
  date,
  providerId,
  text,
  author,
  expiresAt,
}: NonNullable<Awaited<ReturnType<typeof readQuote>>>) {
  return { date, providerId, text, author, expiresAt }
}

export async function getQuoteToday({ id, timeZone }: Account) {
  const owner = new Types.ObjectId(id)
  const calendar = accountCalendar(timeZone)
  const quote = await readQuote(owner, accountDateKey(calendar, new Date()))
  const now = new Date()
  return quote &&
    quote.date === accountDateKey(calendar, now) &&
    quote.expiresAt > now
    ? quoteSnapshot(quote)
    : null
}

export async function revealQuoteToday(account: Account, dayToken: string) {
  const {
    owner,
    activeDate: date,
    dayToken: currentToken,
  } = await ensureCurrentProgress(account)
  if (currentToken !== dayToken) throw dayChangedError()

  const calendar = accountCalendar(account.timeZone)
  const assertSameDay = () => {
    if (accountDateKey(calendar, new Date()) !== date) throw dayChangedError()
  }
  const readCurrentQuote = async () => {
    const quote = await readQuote(owner, date)
    assertSameDay()
    return quote && quote.expiresAt > new Date() ? quote : null
  }

  const existing = await readCurrentQuote()
  if (existing) return quoteSnapshot(existing)

  await requireQuoteIndexes()
  assertSameDay()
  let candidate: Awaited<ReturnType<typeof fetchRandomQuote>>
  try {
    candidate = await fetchRandomQuote()
  } catch (error) {
    const winner = await readCurrentQuote()
    if (winner) return quoteSnapshot(winner)
    throw error
  }
  assertSameDay()

  const currentDay = {
    owner,
    activeDate: date,
    dayToken,
    $expr: { $eq: ['$activeDate', databaseAccountDate(account.timeZone)] },
  }
  const expiresAt = databaseAccountMidnight(
    shiftCalendarDate(date, 1),
    account.timeZone,
  )

  const quote = await runProgressTransaction(async (session) => {
    const progress = await Progress.findOne(currentDay)
      .select('revision')
      .session(session)
      .lean()
    if (!progress) throw dayChangedError()

    const winner = await readQuote(owner, date, session)
    if (winner) return winner

    // Concurrent quotes and the daily closure must write the same Progress document.
    const guarded = await Progress.updateOne(
      { ...currentDay, revision: progress.revision },
      { $inc: { revision: 1 } },
      { session },
    )
    if (guarded.matchedCount !== 1) throw dayChangedError()

    const saved = await DailyQuote.findOneAndUpdate(
      { owner },
      [
        {
          $set: {
            date,
            providerId: candidate.providerId,
            text: { $literal: candidate.text },
            author: { $literal: candidate.author },
            expiresAt,
          },
        },
      ],
      { session, upsert: true, returnDocument: 'after', updatePipeline: true },
    )
      .lean()
      .orFail()
    assertSameDay()
    return saved
  }, ERROR_MESSAGES.QUOTES_UNAVAILABLE)

  assertSameDay()
  return quoteSnapshot(quote)
}
