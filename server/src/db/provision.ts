import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import mongoose from 'mongoose'
import { Progress } from '../models/progress.js'
import { User } from '../models/user.js'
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
    await User.createIndexes()
    await Progress.createIndexes()
    await requireSignupIndexes()
  } finally {
    await mongoose.disconnect()
  }

  console.log('Collections users and progresses and their indexes are ready.')
}

void provisionDatabase().catch(() => {
  console.error(
    'Database provisioning failed. Check the connection, permissions and indexes.',
  )
  process.exitCode = 1
})
