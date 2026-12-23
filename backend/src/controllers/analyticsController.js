import { performance } from 'node:perf_hooks'

import {
  getAnalytics
} from '../services/analyticsService.js'

import {
  analyticsQuerySchema
} from '../validators/analyticsValidator.js'

const ANALYTICS_TTL = 15 * 60

export function createAnalyticsController(db, cache) {

  async function getDashboardAnalytics(req, res) {
    const startedAt = performance.now()

    const validation = analyticsQuerySchema.safeParse(
      req.query
    )

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid analytics parameters',

        errors: validation.error.issues.map(issue => ({
          field: issue.path.join('.'),
          message: issue.message
        }))
      })
    }

    const filters = validation.data

    if (
      filters.userId !== undefined &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'You cannot access another user’s analytics'
      })
    }

    const userId = filters.userId ?? req.user.id

    const currentDate = new Date()

    const year = filters.year ??
      currentDate.getUTCFullYear()

    const month = filters.month ??
      currentDate.getUTCMonth() + 1

    const period = filters.period

    res.set('Cache-Control', 'private, no-store')

    try {
      const versionResult = await db.query(
        `SELECT analytics_version
         FROM users
         WHERE id = $1`,
        [userId]
      )

      if (!versionResult.rows.length) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        })
      }

      const version =
        versionResult.rows[0].analytics_version

      const cacheKey = [
        'finsight',
        'analytics:v2',
        userId,
        `v${version}`,
        period,
        year,
        period === 'month' ? month : 'all'
      ].join(':')

      // Attempt to retrieve cached analytics

      if (cache.isReady) {
        try {
          const cachedData = await cache.get(cacheKey)

          if (cachedData) {
            const analytics = JSON.parse(cachedData)

            const duration =
              performance.now() - startedAt

            res.set('X-Cache', 'HIT')

            res.set(
              'Server-Timing',
              `analytics;dur=${duration.toFixed(2)}`
            )

            return res.status(200).json({
              success: true,
              analytics
            })
          }
        } catch {
          console.warn('Analytics cache read unavailable')
        }
      }

      // Retrieve fresh data from PostgreSQL

      const analytics = await getAnalytics(
        db,
        userId,
        {
          year,
          month,
          period
        }
      )

      let cacheStatus = 'BYPASS'

      // Store analytics for 15 minutes

      if (cache.isReady) {
        try {
          await cache.set(
            cacheKey,
            JSON.stringify(analytics),
            {
              EX: ANALYTICS_TTL
            }
          )

          cacheStatus = 'MISS'
        } catch {
          console.warn('Analytics cache write unavailable')
        }
      }

      const duration = performance.now() - startedAt

      res.set('X-Cache', cacheStatus)

      res.set(
        'Server-Timing',
        `analytics;dur=${duration.toFixed(2)}`
      )

      return res.status(200).json({
        success: true,
        analytics
      })

    } catch (error) {
      console.error(
        'Analytics error',
        error.code ?? error.name
      )

      return res.status(500).json({
        success: false,
        message: 'Unable to generate financial analytics'
      })
    }
  }

  return {
    getDashboardAnalytics
  }
}