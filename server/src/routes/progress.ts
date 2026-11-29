import type { AuthenticatedHandler } from '../middleware/require-auth.js'
import { ensureCurrentProgress } from '../services/ensure-current-progress.js'
import { toProgressSnapshot } from '../utils/progress-snapshot.js'

export const getProgress: AuthenticatedHandler = async (_request, response) => {
  const progress = await ensureCurrentProgress(response.locals.currentUser)
  response.json(toProgressSnapshot(progress))
}
