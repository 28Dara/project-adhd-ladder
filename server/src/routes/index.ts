import { json, Router } from 'express'
import { limitByIp } from '../middleware/rate-limit.js'
import { requireAuth } from '../middleware/require-auth.js'
import { requireDatabase } from '../middleware/require-database.js'
import { HttpError } from '../utils/errors.js'
import { patchHealth, readHealth } from './health.js'
import { cardMutationHandler } from './progress-cards.js'
import { getProgress } from './progress.js'
import { postQuote, readQuote } from './quotes.js'
import { createSignin } from './signin.js'
import { signup } from './signup.js'
import { createUsersRouter } from './users.js'

const minuteMs = 60_000

export function createApiRouter(jwtSecret: string | undefined) {
  const router = Router()
  router.post(
    '/signup',
    limitByIp(15, 60 * minuteMs, 'Too many signup attempts. Try again later.'),
  )
  router.post(
    '/signin',
    limitByIp(10, 15 * minuteMs, 'Too many sign-in attempts. Try again later.'),
  )
  router.use(json({ limit: '16kb' }))
  router.post('/signup', requireDatabase, signup)
  router.post('/signin', requireDatabase, createSignin(jwtSecret))

  router.get('/healthz', (_request, response) => {
    response.json({ status: 'ok' })
  })

  router.use('/users', createUsersRouter(jwtSecret))
  const authenticate = requireAuth(jwtSecret)
  router.get('/health/today', authenticate, readHealth)
  router.patch('/health/today', authenticate, patchHealth)
  router.get('/quotes/today', authenticate, readQuote)
  router.post('/quotes/today', authenticate, postQuote)
  router.get('/progress', authenticate, getProgress)
  router.post(
    '/progress/:ladder/cards',
    authenticate,
    cardMutationHandler('create'),
  )
  router.patch(
    '/progress/:ladder/cards/:id',
    authenticate,
    cardMutationHandler('rename'),
  )
  router.put(
    '/progress/:ladder/cards/:id/check',
    authenticate,
    cardMutationHandler('check'),
  )
  router.delete(
    '/progress/:ladder/cards/:id',
    authenticate,
    cardMutationHandler('delete'),
  )

  router.use((_request, _response, next) => {
    next(new HttpError(404, 'API route not found.'))
  })

  return router
}
