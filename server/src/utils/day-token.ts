import { HttpError } from './errors.js'

export function readDayToken(tokens: string[] | undefined): string {
  if (tokens?.length !== 1 || !tokens[0].trim()) {
    throw new HttpError(400, 'A single X-Day-Token header is required.')
  }
  return tokens[0]
}

export function dayChangedError() {
  return new HttpError(409, 'The account day has changed.', 'DAY_CHANGED')
}
