import type { RequestHandler } from 'express'
import mongoose from 'mongoose'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { HttpError } from '../utils/errors.js'

export function assertDatabaseAvailable(): void {
  if (mongoose.connection.readyState !== mongoose.STATES.connected) {
    throw new HttpError(503, ERROR_MESSAGES.DATABASE_UNAVAILABLE)
  }
}

export const requireDatabase: RequestHandler = (_request, _response, next) => {
  assertDatabaseAvailable()
  next()
}
