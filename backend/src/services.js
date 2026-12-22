import pg from 'pg'
import { createClient } from 'redis'

export function createServices() {
  if (!process.env.DATABASE_URL || !process.env.REDIS_URL) {
    throw new Error('Missing database settings. Run npm run setup from the project root.')
  }
  const db = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 3000,
    query_timeout: 4000
  })
  db.on('error', () => console.error('Idle PostgreSQL connection lost.'))
  const cache = createClient({
    url: process.env.REDIS_URL,
    disableOfflineQueue: true,
    socket: { connectTimeout: 3000 }
  })
  cache.on('error', () => console.error('Redis connection interrupted. Check npm run db:up.'))
  return { db, cache }
}
