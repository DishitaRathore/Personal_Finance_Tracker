import { Router } from 'express'
import { authenticate } from '../middleware/authMiddleware.js'

export function createCategoryRoutes(db, cache) {
  const router = Router()

  router.get('/', authenticate(db), async (req, res) => {
    const cacheKey = 'finsight:categories:v1'

    res.set('Cache-Control', 'private, no-store')

    try {
      if (cache.isReady) {
        try {
          const cachedData = await cache.get(cacheKey)

          if (cachedData) {
            const categories = JSON.parse(cachedData)

            res.set('X-Cache', 'HIT')

            return res.status(200).json({
              success: true,
              categories
            })
          }
        } catch {
          console.warn('Category cache read unavailable')
        }
      }

      const result = await db.query(`
        SELECT id, name
        FROM categories
        ORDER BY name ASC
      `)

      if (cache.isReady) {
        try {
          await cache.set(
            cacheKey,
            JSON.stringify(result.rows),
            { EX: 3600 }
          )
        } catch {
          console.warn('Category cache write unavailable')
        }
      }

      res.set('X-Cache', cache.isReady ? 'MISS' : 'BYPASS')

      return res.status(200).json({
        success: true,
        categories: result.rows
      })

    } catch (error) {
      console.error(
        'Category retrieval failed',
        error.code ?? error.name
      )

      return res.status(500).json({
        success: false,
        message: 'Unable to retrieve categories'
      })
    }
  })

  return router
}