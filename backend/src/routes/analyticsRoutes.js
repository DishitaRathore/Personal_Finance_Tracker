import { Router } from 'express'

import {
  authenticate
} from '../middleware/authMiddleware.js'

import {
  analyticsLimiter
} from '../middleware/rateLimiter.js'

import {
  createAnalyticsController
} from '../controllers/analyticsController.js'

export function createAnalyticsRoutes(db, cache) {
  const router = Router()

  const controller = createAnalyticsController(
    db,
    cache
  )

  router.use(authenticate(db))

  router.use(analyticsLimiter)

  router.get(
    '/',
    controller.getDashboardAnalytics
  )

  return router
}