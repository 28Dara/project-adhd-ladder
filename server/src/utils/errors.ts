export const databaseUnavailableMessage = 'Database temporarily unavailable.'

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message)
  }
}
