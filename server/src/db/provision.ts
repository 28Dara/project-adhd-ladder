import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import mongoose from 'mongoose'
import { Health } from '../models/health.js'
import { Progress } from '../models/progress.js'
import { User } from '../models/user.js'
import { requireHealthIndexes } from './health-indexes.js'
import { requireSignupIndexes } from './signup-indexes.js'

async function provisionDatabase(): Promise<void> {
  if (existsSync('.env')) loadEnvFile('.env')

  const uri = process.env.MONGODB_URI?.trim()
  if (!uri || !/^mongodb(?:\+srv)?:\/\//u.test(uri)) {
    console.error('A valid MONGODB_URI is required to provision the database.')
    process.exitCode = 1
    return
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5_000,
      bufferCommands: false,
    })
    await User.createCollection()
    await Progress.createCollection()
    await Health.createCollection()
    await User.createIndexes()
    await Progress.createIndexes()
    await Health.createIndexes()
    await requireSignupIndexes()
    await requireHealthIndexes()
  } finally {
    await mongoose.disconnect()
  }

  console.log(
    'Collections users, progresses and health and their indexes are ready.',
  )
}

void provisionDatabase().catch(() => {
  console.error(
    'Database provisioning failed. Check the connection, permissions and indexes.',
  )
  process.exitCode = 1
})
