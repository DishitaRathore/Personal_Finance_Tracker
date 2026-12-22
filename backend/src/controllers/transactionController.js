import {
  transactionSchema,
  transactionQuerySchema,
  transactionIdSchema,
  ownerQuerySchema
} from '../validators/transactionValidator.js'

import {
  createTransaction,
  getTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction
} from '../services/transactionService.js'

// Determine which user's data may be accessed

function getOwnerId(req, query) {
  if (query.userId !== undefined) {
    if (req.user.role !== 'admin') {
      return null
    }

    return query.userId
  }

  return req.user.id
}

function validationError(res, error) {
  return res.status(400).json({
    success: false,
    message: 'Invalid transaction data',
    errors: error.issues.map(issue => ({
      field: issue.path.join('.'),
      message: issue.message
    }))
  })
}

function forbidden(res) {
  return res.status(403).json({
    success: false,
    message: 'You cannot access this account'
  })
}

function notFound(res) {
  return res.status(404).json({
    success: false,
    message: 'Transaction not found'
  })
}

function handleError(res, error) {
  if (error.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Invalid category or user'
    })
  }

  console.error(
    'Transaction operation failed',
    error.code ?? error.name
  )

  return res.status(500).json({
    success: false,
    message: 'Unable to process transaction'
  })
}

export function createTransactionController(db) {

  // Add transaction

  async function create(req, res) {
    const body = transactionSchema.safeParse(req.body)
    const query = ownerQuerySchema.safeParse(req.query)

    if (!body.success) {
      return validationError(res, body.error)
    }

    if (!query.success) {
      return validationError(res, query.error)
    }

    const userId = getOwnerId(req, query.data)

    if (!userId) return forbidden(res)

    try {
      const transaction = await createTransaction(
        db,
        userId,
        body.data
      )

      return res.status(201).json({
        success: true,
        message: 'Transaction added successfully',
        transaction
      })
    } catch (error) {
      return handleError(res, error)
    }
  }

  // List transactions

  async function list(req, res) {
    const query = transactionQuerySchema.safeParse(req.query)

    if (!query.success) {
      return validationError(res, query.error)
    }

    const userId = getOwnerId(req, query.data)

    if (!userId) return forbidden(res)

    try {
      const result = await getTransactions(
        db,
        userId,
        query.data
      )

      return res.status(200).json({
        success: true,
        ...result
      })
    } catch (error) {
      return handleError(res, error)
    }
  }

  // View transaction details

  async function details(req, res) {
    const id = transactionIdSchema.safeParse(req.params.id)
    const query = ownerQuerySchema.safeParse(req.query)

    if (!id.success) {
      return validationError(res, id.error)
    }

    if (!query.success) {
      return validationError(res, query.error)
    }

    const userId = getOwnerId(req, query.data)

    if (!userId) return forbidden(res)

    try {
      const transaction = await getTransactionById(
        db,
        userId,
        id.data
      )

      if (!transaction) return notFound(res)

      return res.status(200).json({
        success: true,
        transaction
      })
    } catch (error) {
      return handleError(res, error)
    }
  }

  // Edit transaction

  async function update(req, res) {
    const id = transactionIdSchema.safeParse(req.params.id)
    const body = transactionSchema.safeParse(req.body)
    const query = ownerQuerySchema.safeParse(req.query)

    if (!id.success) {
      return validationError(res, id.error)
    }

    if (!body.success) {
      return validationError(res, body.error)
    }

    if (!query.success) {
      return validationError(res, query.error)
    }

    const userId = getOwnerId(req, query.data)

    if (!userId) return forbidden(res)

    try {
      const transaction = await updateTransaction(
        db,
        userId,
        id.data,
        body.data
      )

      if (!transaction) return notFound(res)

      return res.status(200).json({
        success: true,
        message: 'Transaction updated successfully',
        transaction
      })
    } catch (error) {
      return handleError(res, error)
    }
  }

  // Delete transaction

  async function remove(req, res) {
    const id = transactionIdSchema.safeParse(req.params.id)
    const query = ownerQuerySchema.safeParse(req.query)

    if (!id.success) {
      return validationError(res, id.error)
    }

    if (!query.success) {
      return validationError(res, query.error)
    }

    const userId = getOwnerId(req, query.data)

    if (!userId) return forbidden(res)

    try {
      const deleted = await deleteTransaction(
        db,
        userId,
        id.data
      )

      if (!deleted) return notFound(res)

      return res.status(204).end()
    } catch (error) {
      return handleError(res, error)
    }
  }

  return {
    create,
    list,
    details,
    update,
    remove
  }
}