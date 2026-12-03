import { ERROR_MESSAGES } from '../config/error-messages.js'
import type { AuthenticatedHandler } from '../middleware/require-auth.js'
import { healthGoals, type HealthGoal } from '../models/health.js'
import { getHealthToday, setHealthGoal } from '../services/health-today.js'
import { readAuthBody } from '../utils/credentials.js'
import { readDayToken } from '../utils/day-token.js'
import { HttpError } from '../utils/errors.js'

function isHealthGoal(value: unknown): value is HealthGoal {
  return healthGoals.some((goal) => goal === value)
}

export const readHealth: AuthenticatedHandler = async (_request, response) => {
  response.json(await getHealthToday(response.locals.currentUser))
}

export const patchHealth: AuthenticatedHandler = async (request, response) => {
  const token = readDayToken(request.headersDistinct['x-day-token'])
  const body = readAuthBody(request.body)
  const { goal, checked } = body
  if (
    Object.keys(body).length !== 2 ||
    !Object.hasOwn(body, 'goal') ||
    !Object.hasOwn(body, 'checked') ||
    !isHealthGoal(goal) ||
    typeof checked !== 'boolean'
  ) {
    throw new HttpError(400, ERROR_MESSAGES.HEALTH_FIELDS)
  }
  response.json(
    await setHealthGoal(response.locals.currentUser, token, goal, checked),
  )
}
