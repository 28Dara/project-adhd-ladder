import { existsSync } from 'node:fs'
import { isIP } from 'node:net'
import { loadEnvFile } from 'node:process'
import express from 'express'
import { startDatabaseConnection } from './db/connection.js'
import { clientCors } from './middleware/client-cors.js'
import { errorHandler } from './middleware/error-handler.js'
import { createApiRouter } from './routes/index.js'

const app = express()

app.disable('x-powered-by')

function startServer() {
  try {
    if (existsSync('.env')) loadEnvFile('.env')
  } catch {
    console.error('Could not read the server .env file.')
    process.exitCode = 1
    return
  }

  const port = Number(process.env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('PORT must be an integer between 1 and 65535.')
    process.exitCode = 1
    return
  }

  const host = process.env.HOST?.trim() || '127.0.0.1'
  const secret = process.env.JWT_SECRET
  const jwtSecret =
    secret &&
    secret === secret.trim() &&
    Buffer.byteLength(secret, 'utf8') >= 32
      ? secret
      : undefined
  if (!jwtSecret)
    console.warn(
      'JWT_SECRET is missing or invalid. Authentication is disabled.',
    )

  if (
    process.env.RENDER === 'true' &&
    process.env.TRUST_RENDER_FREE_PROXY === 'true'
  ) {
    // Render Free accepts public ingress through Cloudflare only.
    app.set('trust proxy', 1)
    app.use((request, _response, next) => {
      const clientIp = request.get('CF-Connecting-IP')
      delete request.headers['x-forwarded-for']
      delete request.headers['x-forwarded-host']
      delete request.headers['x-forwarded-proto']
      if (clientIp && isIP(clientIp)) {
        request.headers['x-forwarded-for'] = clientIp
      }
      next()
    })
  }

  app.use(
    '/api',
    clientCors(process.env.CLIENT_ORIGIN),
    createApiRouter(jwtSecret),
    errorHandler,
  )
  app.listen(port, host, (error) => {
    if (error) {
      const detail =
        'code' in error && error.code === 'EADDRINUSE'
          ? 'The port is already in use.'
          : 'Check the port and local network permissions.'
      console.error(`Could not start Express on ${host}:${port}. ${detail}`)
      process.exitCode = 1
      return
    }

    console.log(`Express listening on http://${host}:${port}`)
    startDatabaseConnection()
  })
}

startServer()
