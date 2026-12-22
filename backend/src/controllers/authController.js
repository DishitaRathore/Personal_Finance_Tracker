import {
  registerSchema,
  loginSchema
} from '../validators/authValidator.js'

import {
  registerUser,
  loginUser
} from '../services/authService.js'

export function createAuthController(db) {
  async function register(req, res) {
    const validation = registerSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join('.'),
          message: issue.message
        }))
      })
    }

    try {
      const user = await registerUser(db, validation.data)

      if (!user) {
        return res.status(409).json({
          success: false,
          message: 'Email already registered'
        })
      }

      return res.status(201).json({
        success: true,
        message: 'User registered successfully',
        user
      })

    } catch (error) {
      console.error('Registration failed', error.code ?? error.name)

      return res.status(500).json({
        success: false,
        message: 'Unable to register user'
      })
    }
  }

    async function login(req, res) {
    const validation = loginSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email and password'
      })
    }

    try {
      const result = await loginUser(db, validation.data)

      if (!result) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        })
      }

      res.set('Cache-Control', 'no-store')

      return res.status(200).json({
        success: true,
        message: 'Login successful',
        token: result.token,
        user: result.user
      })

    } catch (error) {
      console.error('Login failed', error.code ?? error.name)

      return res.status(500).json({
        success: false,
        message: 'Unable to login'
      })
    }
  }

  return { register, login }
}