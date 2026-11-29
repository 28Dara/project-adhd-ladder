import { json, Router } from 'express'
import { limitSignup } from '../middleware/limit-signup.js'
import { requireDatabase } from '../middleware/require-database.js'
import { HttpError } from '../utils/errors.js'
import { signup } from './signup.js'

const apiRouter = Router()

apiRouter.post('/signup', limitSignup)
apiRouter.use(json({ limit: '16kb' }))
apiRouter.post('/signup', requireDatabase, signup)

apiRouter.get('/healthz', (_request, response) => {
  response.json({ status: 'ok' })
})

apiRouter.use((_request, _response, next) => {
  next(new HttpError(404, 'API route not found.'))
})

export default apiRouter
