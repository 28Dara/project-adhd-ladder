import type { RequestHandler } from 'express'
import mongoose from 'mongoose'
import { databaseUnavailableMessage, HttpError } from '../utils/errors.js'

export const requireDatabase: RequestHandler = (_request, _response, next) => {
  if (mongoose.connection.readyState !== mongoose.STATES.connected) {
    next(new HttpError(503, databaseUnavailableMessage))
    return
  }

  next()
}
