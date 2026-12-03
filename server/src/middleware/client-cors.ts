import cors from 'cors'

function parseClientOrigins(value: string): string[] {
  return value.split(',').map((entry) => {
    const origin = entry.trim()
    if (!/^https?:\/\//iu.test(origin) || origin.includes('*')) {
      throw new Error('Expected an explicit HTTP or HTTPS origin.')
    }

    const url = new URL(origin)
    if (url.href !== `${url.origin}/`) {
      throw new Error('Expected an origin without a path or credentials.')
    }
    return url.origin
  })
}

export function clientCors(value: string | undefined) {
  let origins: string[] = []
  if (!value?.trim()) {
    console.warn('CLIENT_ORIGIN is missing. Cross-origin access is disabled.')
  } else {
    try {
      origins = parseClientOrigins(value)
    } catch {
      console.warn('CLIENT_ORIGIN is invalid. Cross-origin access is disabled.')
    }
  }

  return cors({
    origin: origins,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Day-Token'],
  })
}
