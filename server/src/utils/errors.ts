export const databaseUnavailableMessage = 'Database temporarily unavailable.'

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
