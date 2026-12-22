import { Router } from 'express'
import { createAuthController } from '../controllers/authController.js'
import { authLimiter } from '../middleware/rateLimiter.js'

export function createAuthRoutes(db) {
  const router = Router()

  const authController = createAuthController(db)

  router.use(authLimiter)

  router.post('/register', authController.register)

  router.post('/login', authController.login)

  return router
}