import swagger from 'swagger-ui-express'
import { spec } from './openapi.js'
import express from 'express'
import helmet from 'helmet'

import {
  createAuthRoutes
} from './routes/authRoutes.js'

import {
  createUserRoutes
} from './routes/userRoutes.js'

import {
  createTransactionRoutes
} from './routes/transactionRoutes.js'

import {
  createCategoryRoutes
} from './routes/categoryRoutes.js'

import {
  createAnalyticsRoutes
} from './routes/analyticsRoutes.js'

export function createApp({ db, cache }) {
  const app = express()

  app.use(helmet({ contentSecurityPolicy: { directives: {
    upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
  } } }))

  app.get('/api/openapi.json', (_req, res) => res.json(spec))
  app.use('/api/docs', swagger.serve, swagger.setup(null, {
    customSiteTitle: 'FinSight API',
    swaggerOptions: { url: '/api/openapi.json', validatorUrl: null, persistAuthorization: false }
  }))

  app.use(express.json({
    limit: '16kb'
  }))

  // Health check

  app.get('/api/health', async (_request, response) => {
    const [postgres, redis] = await Promise.allSettled([
      db.query('SELECT id FROM categories LIMIT 1'),
      cache.ping()
    ])

    const postgresReady =
      postgres.status === 'fulfilled'

    const redisReady =
      redis.status === 'fulfilled' &&
      redis.value === 'PONG'

    const ok = postgresReady && redisReady

    response
      .set('Cache-Control', 'no-store')
      .status(ok ? 200 : 503)
      .json({
        ok,

        postgres: postgresReady
          ? 'ready'
          : 'unavailable',

        redis: redisReady
          ? 'ready'
          : 'unavailable'
      })
  })

  // Authentication

  app.use(
    '/api/auth',
    createAuthRoutes(db)
  )

  // User management

  app.use(
    '/api',
    createUserRoutes(db)
  )

  // Transaction management

  app.use(
    '/api/transactions',
    createTransactionRoutes(db)
  )

  // Categories

  app.use(
    '/api/categories',
    createCategoryRoutes(db, cache)
  )

  // Financial analytics

  app.use(
    '/api/analytics',
    createAnalyticsRoutes(db, cache)
  )

  // Unknown API routes

  app.use('/api', (req, res) => {
    res.status(404).json({
      success: false,
      message: 'API endpoint not found'
    })
  })

  // Central error handling

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error)
    }

    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({
        success: false,
        message: 'Invalid JSON request'
      })
    }

    if (error.type === 'entity.too.large') {
      return res.status(413).json({
        success: false,
        message: 'Request body is too large'
      })
    }

    console.error(
      'Unexpected server error',
      error.code ?? error.name
    )

    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    })
  })

  return app
}