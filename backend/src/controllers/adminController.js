import {
  adminCreateUserSchema,
  adminUpdateUserSchema,
  adminUserQuerySchema,
  userIdSchema
} from '../validators/adminValidator.js'

import {
  getAdminStatistics,
  getAllUsers,
  getUserById,
  createUser,
  updateUser
} from '../services/adminService.js'

function validationError(res, error) {
  return res.status(400).json({
    success: false,

    message: 'Invalid request data',

    errors: error.issues.map(issue => ({
      field: issue.path.join('.'),
      message: issue.message
    }))
  })
}

function serverError(res, error) {
  console.error(
    'Admin operation failed',
    error.code ?? error.name
  )

  return res.status(500).json({
    success: false,
    message: 'Unable to complete admin operation'
  })
}

export function createAdminController(db) {

  // Dashboard statistics

  async function statistics(req, res) {
    try {
      const stats = await getAdminStatistics(db)

      return res.status(200).json({
        success: true,
        statistics: stats
      })

    } catch (error) {
      return serverError(res, error)
    }
  }

  // Retrieve all users

  async function list(req, res) {

    const validation =
      adminUserQuerySchema.safeParse(req.query)

    if (!validation.success) {
      return validationError(res, validation.error)
    }

    try {
      const result = await getAllUsers(
        db,
        validation.data
      )

      return res.status(200).json({
        success: true,
        ...result
      })

    } catch (error) {
      return serverError(res, error)
    }
  }

  // Retrieve user details

  async function details(req, res) {

    const validation = userIdSchema.safeParse(
      req.params.id
    )

    if (!validation.success) {
      return validationError(res, validation.error)
    }

    try {
      const user = await getUserById(
        db,
        validation.data
      )

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        })
      }

      return res.status(200).json({
        success: true,
        user
      })

    } catch (error) {
      return serverError(res, error)
    }
  }

  // Create an account

  async function create(req, res) {

    const validation =
      adminCreateUserSchema.safeParse(req.body)

    if (!validation.success) {
      return validationError(res, validation.error)
    }

    try {
      const user = await createUser(
        db,
        validation.data
      )

      if (!user) {
        return res.status(409).json({
          success: false,
          message: 'Email already registered'
        })
      }

      return res.status(201).json({
        success: true,
        message: 'User created successfully',
        user
      })

    } catch (error) {
      return serverError(res, error)
    }
  }

  // Change role or account status

  async function update(req, res) {

    const idValidation = userIdSchema.safeParse(
      req.params.id
    )

    const bodyValidation =
      adminUpdateUserSchema.safeParse(req.body)

    if (!idValidation.success) {
      return validationError(
        res,
        idValidation.error
      )
    }

    if (!bodyValidation.success) {
      return validationError(
        res,
        bodyValidation.error
      )
    }

    try {
      const result = await updateUser(
        db,
        req.user.id,
        idValidation.data,
        bodyValidation.data
      )

      if (result.error === 'USER_NOT_FOUND') {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        })
      }

      if (result.error === 'SELF_MODIFICATION') {
        return res.status(403).json({
          success: false,
          message: 'You cannot modify your own permissions'
        })
      }

      if (result.error === 'LAST_ADMIN') {
        return res.status(409).json({
          success: false,
          message: 'At least one active administrator is required'
        })
      }

      if (result.error === 'ADMIN_ACCESS_REQUIRED') {
        return res.status(403).json({
          success: false,
          message: 'Administrator access required'
        })
      }

      return res.status(200).json({
        success: true,
        message: 'User updated successfully',
        user: result.user
      })

    } catch (error) {
      return serverError(res, error)
    }
  }

  return {
    statistics,
    list,
    details,
    create,
    update
  }
}