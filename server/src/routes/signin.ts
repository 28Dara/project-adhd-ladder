import { randomBytes } from 'node:crypto'
import bcrypt from 'bcrypt'
import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import { User } from '../models/user.js'
import {
  bcryptCost,
  readAuthBody,
  readCredentials,
} from '../utils/credentials.js'
import { HttpError } from '../utils/errors.js'

export function createSignin(jwtSecret: string | undefined): RequestHandler {
  if (!jwtSecret) {
    return () => {
      throw new HttpError(503, 'Sign-in temporarily unavailable.')
    }
  }

  // Compare once at the signup cost even when the email has no account.
  const dummyHash = bcrypt.hashSync(randomBytes(32).toString('hex'), bcryptCost)

  return async (request, response) => {
    const { email, password } = readCredentials(readAuthBody(request.body))
    const user = await User.findOne({ email }).select('+passwordHash').lean()
    const matches = await bcrypt.compare(
      password,
      user?.passwordHash ?? dummyHash,
    )

    if (!user || !matches) {
      throw new HttpError(401, 'Invalid email or password.')
    }

    const token = jwt.sign({}, jwtSecret, {
      algorithm: 'HS256',
      subject: user._id.toHexString(),
      expiresIn: '7d',
    })
    response.set('Cache-Control', 'no-store').json({ token })
  }
}
