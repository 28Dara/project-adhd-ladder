import { randomBytes } from 'node:crypto'
import bcrypt from 'bcrypt'
import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import { BCRYPT_COST, JWT_ALGORITHM, JWT_EXPIRY } from '../config/constants.js'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { User } from '../models/user.js'
import { readAuthBody, readCredentials } from '../utils/credentials.js'
import { HttpError } from '../utils/errors.js'

export function createSignin(jwtSecret: string | undefined): RequestHandler {
  if (!jwtSecret) {
    return () => {
      throw new HttpError(503, ERROR_MESSAGES.SIGNIN_UNAVAILABLE)
    }
  }

  // Compare once at the signup cost even when the email has no account.
  const dummyHash = bcrypt.hashSync(
    randomBytes(32).toString('hex'),
    BCRYPT_COST,
  )

  return async (request, response) => {
    const { email, password } = readCredentials(
      readAuthBody(request.body),
      'signin',
    )
    const user = await User.findOne({ email }).select('+passwordHash').lean()
    const matches = await bcrypt.compare(
      password,
      user?.passwordHash ?? dummyHash,
    )

    if (!user || !matches) {
      throw new HttpError(401, ERROR_MESSAGES.INVALID_CREDENTIALS)
    }

    const token = jwt.sign({}, jwtSecret, {
      algorithm: JWT_ALGORITHM,
      subject: user._id.toHexString(),
      expiresIn: JWT_EXPIRY,
    })
    response.set('Cache-Control', 'no-store').json({ token })
  }
}
