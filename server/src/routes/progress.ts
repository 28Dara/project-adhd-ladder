import { Types } from 'mongoose'
import type { AuthenticatedHandler } from '../middleware/require-auth.js'
import { Progress } from '../models/progress.js'
import { accountCalendar } from '../models/user.js'
import { accountDateKey } from '../utils/account-date.js'
import { HttpError } from '../utils/errors.js'
import { toProgressSnapshot } from '../utils/progress-snapshot.js'

export const getProgress: AuthenticatedHandler = async (_request, response) => {
  const { id, timeZone } = response.locals.currentUser
  const progress = await Progress.findOne({ owner: new Types.ObjectId(id) })
    .select('activeDate dayToken revision activities learning life -_id')
    .lean()

  if (!progress)
    throw new Error('Progress is missing for the authenticated account.')

  const today = accountDateKey(accountCalendar(timeZone), new Date())
  if (progress.activeDate !== today) {
    throw new HttpError(
      409,
      'Progress is not ready for the current account date.',
    )
  }

  response.json(toProgressSnapshot(progress))
}
