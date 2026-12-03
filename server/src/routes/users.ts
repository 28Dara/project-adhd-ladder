import { Router } from 'express'
import {
  type AuthenticatedHandler,
  rejectAuthentication,
  requireAuth,
} from '../middleware/require-auth.js'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { User } from '../models/user.js'
import { readAuthBody } from '../utils/credentials.js'
import { HttpError } from '../utils/errors.js'
import {
  readDisplayName,
  toUserProfile,
  userProfileFields,
} from '../utils/user-profile.js'

const getProfile: AuthenticatedHandler = (_request, response) => {
  response.json(response.locals.currentUser)
}

const updateProfile: AuthenticatedHandler = async (request, response) => {
  const body = readAuthBody(request.body)
  if (Object.keys(body).length !== 1 || !Object.hasOwn(body, 'displayName')) {
    throw new HttpError(400, ERROR_MESSAGES.PROFILE_FIELDS)
  }

  const displayName = readDisplayName(body.displayName)
  const user = await User.findByIdAndUpdate(
    response.locals.currentUser.id,
    { $set: { displayName } },
    { returnDocument: 'after', runValidators: true },
  )
    .select(userProfileFields)
    .lean()
  if (!user) rejectAuthentication(response)

  response.json(toUserProfile(user))
}

export function createUsersRouter(jwtSecret: string | undefined) {
  const router = Router()
  const authenticate = requireAuth(jwtSecret)
  router.get('/me', authenticate, getProfile)
  router.patch('/me', authenticate, updateProfile)
  return router
}
