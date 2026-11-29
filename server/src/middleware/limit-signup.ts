import type { RequestHandler } from 'express'
import { HttpError } from '../utils/errors.js'

const hourMs = 60 * 60 * 1000
const attemptLimit = 5
const attemptsByIp = new Map<string, number[]>()

setInterval(() => {
  const cutoff = Date.now() - hourMs
  for (const [ip, attempts] of attemptsByIp) {
    if (attempts[attempts.length - 1] <= cutoff) attemptsByIp.delete(ip)
  }
}, 60_000).unref()

export const limitSignup: RequestHandler = (request, response, next) => {
  // Use the connection address until a trusted proxy is configured.
  const ip = request.socket.remoteAddress ?? 'unknown'
  const now = Date.now()
  const attempts = (attemptsByIp.get(ip) ?? []).filter(
    (timestamp) => timestamp > now - hourMs,
  )

  if (attempts.length >= attemptLimit) {
    response.set(
      'Retry-After',
      String(Math.ceil((attempts[0] + hourMs - now) / 1000)),
    )
    next(new HttpError(429, 'Too many signup attempts. Try again later.'))
    return
  }

  attempts.push(now)
  attemptsByIp.set(ip, attempts)
  next()
}
