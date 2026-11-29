import type { AuthenticatedHandler } from '../middleware/require-auth.js'
import { getQuoteToday, revealQuoteToday } from '../services/quote-today.js'
import { readDayToken } from '../utils/day-token.js'

export const readQuote: AuthenticatedHandler = async (_request, response) => {
  response.json(await getQuoteToday(response.locals.currentUser))
}

export const postQuote: AuthenticatedHandler = async (request, response) => {
  const token = readDayToken(request.headersDistinct['x-day-token'])
  response.json(await revealQuoteToday(response.locals.currentUser, token))
}
