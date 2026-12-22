import express from 'express'
import helmet from 'helmet'
import { createAuthRoutes } from './routes/authRoutes.js'
import { createUserRoutes } from './routes/userRoutes.js'

export function createApp({ db, cache }) {
  const app = express()
  app.use(helmet())
  app.use(express.json({ limit: '16kb' }))

  // Readiness only. No financial data or connection strings belong here.
  app.get('/api/health', async (_request, response) => {
    const [postgres, redis] = await Promise.allSettled([
      db.query('SELECT id FROM categories LIMIT 1'),
      cache.ping()
    ])
    const postgresReady = postgres.status === 'fulfilled'
    const redisReady = redis.status === 'fulfilled' && redis.value === 'PONG'
    const ok = postgresReady && redisReady
    response.set('Cache-Control', 'no-store').status(ok ? 200 : 503).json({
      ok,
      postgres: postgresReady ? 'ready' : 'unavailable',
      redis: redisReady ? 'ready' : 'unavailable'
    })
  })

  app.use('/api/auth', createAuthRoutes(db))
  app.use('/api', createUserRoutes(db))
  return app
}
