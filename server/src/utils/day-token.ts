import { ERROR_MESSAGES } from '../config/error-messages.js'
import { HttpError } from './errors.js'

export function readDayToken(tokens: string[] | undefined): string {
  if (tokens?.length !== 1 || !tokens[0].trim()) {
    throw new HttpError(400, ERROR_MESSAGES.DAY_TOKEN_REQUIRED)
  }
  return tokens[0]
}

export function dayChangedError() {
  return new HttpError(409, ERROR_MESSAGES.DAY_CHANGED, 'DAY_CHANGED')
}
