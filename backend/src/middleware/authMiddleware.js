import { verifyToken } from '../utils/jwt.js'

export function authenticate(db) {
  return async (req, res, next) => {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      })
    }

    const token = authHeader.slice(7).trim()

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Token missing'
      })
    }

    let decoded

    try {
      decoded = verifyToken(token)
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token'
      })
    }

    try {
      const query = `
        SELECT id, email, role, active
        FROM users
        WHERE id = $1
      `

      const result = await db.query(query, [decoded.sub])

      const user = result.rows[0]

      if (!user || !user.active) {
        return res.status(401).json({
          success: false,
          message: 'Account unavailable'
        })
      }

      if (user.role !== decoded.role) {
        return res.status(401).json({
          success: false,
          message: 'Permissions changed. Please login again.'
        })
      }

      req.user = {
        id: user.id,
        email: user.email,
        role: user.role
      }

      next()

    } catch (error) {
      console.error(
        'Authentication error',
        error.code ?? error.name
      )

      return res.status(500).json({
        success: false,
        message: 'Unable to verify authentication'
      })
    }
  }
}
export function authorize(...allowedRoles) {
  return (req, res, next) => {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      })
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action'
      })
    }

    next()
  }
}