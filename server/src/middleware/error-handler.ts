import type { ErrorRequestHandler, Request } from 'express'
import mongoose from 'mongoose'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { HttpError } from '../utils/errors.js'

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
      return new HttpError(400, ERROR_MESSAGES.INVALID_JSON)
    case 'request.aborted':
    case 'request.size.invalid':
      return new HttpError(400, ERROR_MESSAGES.INVALID_BODY)
    case 'entity.too.large':
      return new HttpError(413, ERROR_MESSAGES.BODY_TOO_LARGE)
    case 'charset.unsupported':
    case 'encoding.unsupported':
      return new HttpError(415, ERROR_MESSAGES.UNSUPPORTED_ENCODING)
  }
}

function logFailure(
  request: Request,
  status: 500 | 503,
  category: 'database_connection' | 'database' | 'unexpected',
) {
  // Express supplies the matched route pattern. The request URL can contain user data.
  const route: unknown = request.route?.path
  console.error('API request failed.', {
    method: request.method,
    route: typeof route === 'string' ? route : 'unmatched',
    status,
    category,
  })
}

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  request,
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
    logFailure(request, 503, 'database_connection')
    response.status(503).json({ message: ERROR_MESSAGES.DATABASE_UNAVAILABLE })
    return
  }

  logFailure(
    request,
    500,
    error instanceof mongoose.mongo.MongoError ? 'database' : 'unexpected',
  )
  response.status(500).json({ message: ERROR_MESSAGES.INTERNAL })
}
