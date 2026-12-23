import { Router } from 'express'

import {
  authenticate,
  authorize
} from '../middleware/authMiddleware.js'

import {
  createAdminController
} from '../controllers/adminController.js'

export function createUserRoutes(db) {

  const router = Router()

  const adminController = createAdminController(db)

  const requireLogin = authenticate(db)

  const requireAdmin = authorize('admin')

  function preventCaching(req, res, next) {
    res.set('Cache-Control', 'private, no-store')

    next()
  }

  // Current authenticated user

  router.get(
    '/me',
    requireLogin,
    preventCaching,
    (req, res) => {

      return res.status(200).json({
        success: true,
        message: 'User profile retrieved successfully',
        user: req.user
      })

    }
  )

  // Administrative statistics

  router.get(
    '/admin/statistics',
    requireLogin,
    requireAdmin,
    preventCaching,
    adminController.statistics
  )

  // Retrieve all users

  router.get(
    '/users',
    requireLogin,
    requireAdmin,
    preventCaching,
    adminController.list
  )

  // Retrieve an individual user

  router.get(
    '/users/:id',
    requireLogin,
    requireAdmin,
    preventCaching,
    adminController.details
  )

  // Create a user

  router.post(
    '/users',
    requireLogin,
    requireAdmin,
    preventCaching,
    adminController.create
  )

  // Update role or account status

  router.patch(
    '/users/:id',
    requireLogin,
    requireAdmin,
    preventCaching,
    adminController.update
  )

  return router
}