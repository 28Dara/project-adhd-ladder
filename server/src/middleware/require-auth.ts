import type { Request, RequestHandler, Response } from 'express'
import jwt, { type JwtPayload } from 'jsonwebtoken'
import { User } from '../models/user.js'
import { HttpError } from '../utils/errors.js'
import { toUserProfile, userProfileFields } from '../utils/user-profile.js'
import { assertDatabaseAvailable } from './require-database.js'

type AuthLocals = { currentUser: ReturnType<typeof toUserProfile> }
export type AuthenticatedHandler = RequestHandler<
  Record<string, string>,
  unknown,
  unknown,
  Request['query'],
  AuthLocals
>

function verifiedSubject(token: string, secret: string): string | undefined {
  let payload: JwtPayload | string
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] })
  } catch {
    return
  }

  if (
    payload !== null &&
    typeof payload === 'object' &&
    Number.isSafeInteger(payload.exp) &&
    typeof payload.sub === 'string' &&
    /^[a-f0-9]{24}$/iu.test(payload.sub)
  ) {
    return payload.sub
  }
}

export function rejectAuthentication(response: Response): never {
  response.set('WWW-Authenticate', 'Bearer')
  throw new HttpError(401, 'Authentication required.')
}

export function requireAuth(secret: string | undefined): AuthenticatedHandler {
  return async (request, response, next) => {
    if (!secret) {
      throw new HttpError(503, 'Authentication temporarily unavailable.')
    }

    const headers = request.headersDistinct.authorization
    const token =
      headers?.length === 1
        ? /^Bearer +([\w-]+\.[\w-]+\.[\w-]+)$/iu.exec(headers[0])?.[1]
        : undefined
    const userId = token && verifiedSubject(token, secret)
    if (!userId) rejectAuthentication(response)

    assertDatabaseAvailable()
    const user = await User.findById(userId).select(userProfileFields).lean()
    if (!user) rejectAuthentication(response)

    response.set('Cache-Control', 'no-store')
    response.locals.currentUser = toUserProfile(user)
    next()
  }
}
