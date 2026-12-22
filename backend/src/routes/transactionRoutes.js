import { Router } from 'express'

import {
  authenticate,
  authorize
} from '../middleware/authMiddleware.js'

import {
  transactionLimiter
} from '../middleware/rateLimiter.js'

import {
  createTransactionController
} from '../controllers/transactionController.js'

export function createTransactionRoutes(db) {
  const router = Router()

  const controller = createTransactionController(db)

  router.use(authenticate(db))

  router.use(transactionLimiter)

  router.use((req, res, next) => {
    res.set('Cache-Control', 'private, no-store')
    next()
  })

  // All authenticated users

  router.get('/', controller.list)

  router.get('/:id', controller.details)

  // Only admin and regular users

  router.post(
    '/',
    authorize('admin', 'user'),
    controller.create
  )

  router.put(
    '/:id',
    authorize('admin', 'user'),
    controller.update
  )

  router.delete(
    '/:id',
    authorize('admin', 'user'),
    controller.remove
  )

  return router
}