import type { RequestHandler } from 'express'
import mongoose from 'mongoose'
import { databaseUnavailableMessage, HttpError } from '../utils/errors.js'

export function assertDatabaseAvailable(): void {
  if (mongoose.connection.readyState !== mongoose.STATES.connected) {
    throw new HttpError(503, databaseUnavailableMessage)
  }
}

export const requireDatabase: RequestHandler = (_request, _response, next) => {
  assertDatabaseAvailable()
  next()
}
