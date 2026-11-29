import type { ErrorRequestHandler } from 'express'
import mongoose from 'mongoose'
import { databaseUnavailableMessage, HttpError } from '../utils/errors.js'

function getPublicError(error: unknown): HttpError | undefined {
  if (
    error instanceof HttpError &&
    ((error.status >= 400 && error.status < 500) ||
      error.status === 502 ||
      error.status === 503)
  ) {
    return error
  }

  if (!(error instanceof Error) || !('type' in error)) return

  switch (error.type) {
    case 'entity.parse.failed':
      return new HttpError(400, 'Invalid JSON body.')
    case 'request.aborted':
    case 'request.size.invalid':
      return new HttpError(400, 'Invalid request body.')
    case 'entity.too.large':
      return new HttpError(413, 'JSON body is too large.')
    case 'charset.unsupported':
    case 'encoding.unsupported':
      return new HttpError(415, 'Unsupported JSON charset or encoding.')
  }
}

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(new Error('Response already started.'))
    return
  }

  const publicError = getPublicError(error)
  if (publicError) {
    response.status(publicError.status).json({
      message: publicError.message,
      code: publicError.code,
    })
    return
  }

  if (
    error instanceof mongoose.mongo.MongoNetworkError ||
    error instanceof mongoose.mongo.MongoServerSelectionError
  ) {
    response.status(503).json({ message: databaseUnavailableMessage })
    return
  }

  console.error('Unexpected API error.')
  response.status(500).json({ message: 'Internal server error.' })
}
