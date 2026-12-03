import mongoose from 'mongoose'

const retryDelayMs = 10_000
const invalidUriMessage =
  'MONGODB_URI is invalid. Check the server environment.'
let started = false

async function connect(uri: string): Promise<void> {
  try {
    await mongoose.connect(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5_000,
      bufferCommands: false,
    })
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined
    if (
      error instanceof mongoose.mongo.MongoParseError ||
      error instanceof mongoose.mongo.MongoInvalidArgumentError ||
      (error instanceof mongoose.mongo.MongoRuntimeError &&
        cause instanceof TypeError &&
        'code' in cause &&
        cause.code === 'ERR_INVALID_URL')
    ) {
      console.error(invalidUriMessage)
      return
    }

    console.warn('MongoDB initial connection failed. Retrying in 10 seconds.')
    // The driver handles reconnects after an initial connection succeeds.
    setTimeout(() => void connect(uri), retryDelayMs).unref()
  }
}

export function startDatabaseConnection(): void {
  if (started) return
  started = true

  const uri = process.env.MONGODB_URI?.trim()
  if (!uri) {
    console.warn('MONGODB_URI is missing. MongoDB is disabled.')
    return
  }

  if (!/^mongodb(?:\+srv)?:\/\//u.test(uri)) {
    console.error(invalidUriMessage)
    return
  }

  let hasConnected = false
  mongoose.connection.on('connected', () => {
    hasConnected = true
    console.log('MongoDB connection available.')
  })
  mongoose.connection.on('disconnected', () => {
    if (hasConnected) console.warn('MongoDB connection lost.')
  })
  mongoose.connection.on('error', () => {
    if (hasConnected) console.warn('MongoDB connection error.')
  })

  void connect(uri)
}
