import { Router } from 'express'

import {
  authenticate,
  authorize
} from '../middleware/authMiddleware.js'

export function createUserRoutes(db) {
  const router = Router()

  router.get(
    '/me',
    authenticate(db),
    (req, res) => {
      res.set('Cache-Control', 'no-store')

      return res.status(200).json({
        success: true,
        message: 'User profile retrieved successfully',
        user: req.user
      })
    }
  )

  router.get(
    '/users',
    authenticate(db),
    authorize('admin'),
    async (req, res) => {

      try {
        const result = await db.query(`
          SELECT id, email, role, active, created_at
          FROM users
          ORDER BY created_at DESC
        `)

        res.set('Cache-Control', 'no-store')

        return res.status(200).json({
          success: true,
          users: result.rows
        })

      } catch (error) {
        console.error(
          'Unable to retrieve users',
          error.code ?? error.name
        )

        return res.status(500).json({
          success: false,
          message: 'Unable to retrieve users'
        })
      }
    }
  )

  return router
}