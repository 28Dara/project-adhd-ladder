import type { RequestHandler } from 'express'
import { HttpError } from '../utils/errors.js'

export function limitByIp(
  attemptLimit: number,
  windowMs: number,
  errorMessage: string,
): RequestHandler {
  const attemptsByIp = new Map<string, number[]>()

  setInterval(() => {
    const cutoff = Date.now() - windowMs
    for (const [ip, attempts] of attemptsByIp) {
      if (attempts[attempts.length - 1] <= cutoff) attemptsByIp.delete(ip)
    }
  }, 60_000).unref()

  return (request, response, next) => {
    // Use the connection address until a trusted proxy is configured.
    const ip = request.socket.remoteAddress ?? 'unknown'
    const now = Date.now()
    const attempts = (attemptsByIp.get(ip) ?? []).filter(
      (timestamp) => timestamp > now - windowMs,
    )

    if (attempts.length >= attemptLimit) {
      response.set(
        'Retry-After',
        String(Math.ceil((attempts[0] + windowMs - now) / 1000)),
      )
      next(new HttpError(429, errorMessage))
      return
    }

    attempts.push(now)
    attemptsByIp.set(ip, attempts)
    next()
  }
}
