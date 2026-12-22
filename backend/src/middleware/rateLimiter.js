import { rateLimit } from 'express-rate-limit'

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,

  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message: 'Too many authentication attempts. Try again later.'
  }
})

export const transactionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 100,

  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: req => String(req.user.id),

  message: {
    success: false,
    message: 'Transaction request limit exceeded. Try again later.'
  }
})

export const analyticsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 50,

  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: req => String(req.user.id),

  message: {
    success: false,
    message: 'Analytics request limit exceeded. Try again later.'
  }
})